import os
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.getenv("BASE_URL", "http://127.0.0.1:5173")
SHOTS = Path(__file__).resolve().parent.parent / "docs" / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)
results = []


def step(name):
    def deco(fn):
        def run(*a, **k):
            try:
                fn(*a, **k)
                results.append((name, True, ""))
                print(f"  PASS  {name}")
            except Exception as exc:  # noqa: BLE001
                results.append((name, False, str(exc).splitlines()[0]))
                print(f"  FAIL  {name}: {str(exc).splitlines()[0]}")
                raise
        return run
    return deco


def shot(page, name, full=True):
    if full:  
        h = page.evaluate("document.body.scrollHeight")
        for y in range(0, h, 500):
            page.evaluate(f"window.scrollTo(0, {y})")
            page.wait_for_timeout(120)
        page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(1500) 
    page.screenshot(path=str(SHOTS / f"{name}.png"), full_page=full)


def main():
    with sync_playwright() as p:
        launch = {"headless": True}
        if os.getenv("CHROME_PATH"):
            launch["executable_path"] = os.getenv("CHROME_PATH")
        browser = p.chromium.launch(**launch)
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()
        console_errors = []
        page.on("console", lambda m: m.type == "error" and console_errors.append(m.text))
        page.on("pageerror", lambda e: console_errors.append(str(e)))

        @step("Landing page renders with live metrics and all four team members")
        def landing():
            page.goto(BASE)
            expect(page.get_by_role("heading", name="Smarter Health Insights, Powered by AI.")).to_be_visible()
            expect(page.get_by_text("deployed").first).to_be_visible(timeout=8000)
            for n in ["Vakul Mittal", "Kartik Garg", "Vaibhav Ahluwalia", "Amay Kumar Tiwary"]:
                expect(page.locator("#team").get_by_text(n)).to_be_visible()
                expect(page.locator("footer").get_by_text(n).first).to_be_visible()
            expect(page.get_by_text("Intelligence for a Healthier Tomorrow.").first).to_be_visible()
            shot(page, "01-landing")

        @step("Dashboard opens directly, with no login, and starts empty")
        def no_login():
            r = page.request.delete(f"{BASE}/api/predictions")
            assert r.ok, r.status
            page.goto(BASE)
            page.get_by_role("link", name="Get started").first.click()
            expect(page).to_have_url(re.compile(r"/dashboard$"))
            expect(page.get_by_text("No predictions yet").first).to_be_visible(timeout=8000)
            expect(page.get_by_role("button", name="Log out")).to_have_count(0)

        @step("Old login and register URLs no longer exist (404 page)")
        def old_auth_urls():
            for path in ("/login", "/register", "/profile"):
                page.goto(f"{BASE}{path}")
                expect(page.get_by_text("This page does not exist")).to_be_visible()

        @step("Diabetes form rejects missing and out-of-range values client-side")
        def diabetes_invalid():
            page.goto(f"{BASE}/predict/diabetes")
            expect(page.get_by_label("Glucose")).to_be_visible(timeout=8000)
            page.get_by_role("button", name="Run prediction").click()
            expect(page.get_by_text("Glucose is required.")).to_be_visible()
            page.get_by_label("BMI").fill("500")
            page.get_by_label("Glucose").fill("120")
            expect(page.get_by_text("Must be at most 80.")).to_be_visible()
            shot(page, "04-diabetes-validation")

        @step("Diabetes prediction: React -> Express -> Flask -> model -> MongoDB -> result page")
        def diabetes_predict():
            page.goto(f"{BASE}/predict/diabetes")
            vals = {"Pregnancies": "6", "Glucose": "148", "Blood Pressure": "72", "Skin Thickness": "35",
                    "BMI": "33.6", "Diabetes Pedigree Function": "0.627", "Age": "50"}
            for label, v in vals.items():
                page.get_by_label(label).fill(v)  # Insulin left blank on purpose (optional -> imputed)
            shot(page, "05-diabetes-form")
            page.get_by_role("button", name="Run prediction").click()
            expect(page).to_have_url(re.compile(r"/results/[a-f0-9]{24}$"), timeout=15000)
            expect(page.get_by_text("Model classification")).to_be_visible()
            expect(page.get_by_text(re.compile(r"^(Positive|Negative)$")).first).to_be_visible()
            expect(page.get_by_text("Not provided (imputed)")).to_be_visible()
            expect(page.get_by_text("is not a medical diagnostic tool").first).to_be_visible()
            shot(page, "06-diabetes-result")

        @step("Breast cancer prediction with all 30 features in accordions")
        def cancer_predict():
            page.goto(f"{BASE}/predict/cancer")
            expect(page.get_by_text("Mean Features")).to_be_visible(timeout=8000)
            page.get_by_role("button", name="Malignant sample").click()
            page.get_by_role("button", name=re.compile("Standard Error Features")).click()
            page.get_by_role("button", name=re.compile("Worst Features")).click()
            expect(page.get_by_text("10/10")).to_have_count(3)
            shot(page, "07-cancer-form")
            page.get_by_role("button", name="Run prediction").click()
            expect(page).to_have_url(re.compile(r"/results/[a-f0-9]{24}$"), timeout=15000)
            expect(page.get_by_text("Malignant", exact=True).first).to_be_visible()
            shot(page, "08-cancer-result")
            page.goto(f"{BASE}/predict/cancer")
            page.get_by_role("button", name="Benign sample").click()
            page.get_by_role("button", name="Run prediction").click()
            expect(page).to_have_url(re.compile(r"/results/"), timeout=15000)
            expect(page.get_by_text("Benign", exact=True).first).to_be_visible()

        @step("Cancer form: a missing field opens its section and blocks submit")
        def cancer_missing():
            page.goto(f"{BASE}/predict/cancer")
            page.get_by_role("button", name="Benign sample").click()
            worst = page.get_by_role("button", name=re.compile("Worst Features"))
            worst.click()
            page.get_by_label("Concave Points (Worst)").fill("")
            worst.click()  
            expect(worst).to_have_attribute("aria-expanded", "false")
            page.get_by_role("button", name="Run prediction").click()
            expect(worst).to_have_attribute("aria-expanded", "true")
            expect(page.get_by_text("Concave Points (Worst) is required.")).to_be_visible()
            expect(page).to_have_url(re.compile(r"/predict/cancer$"))

        @step("Dashboard statistics reflect the saved predictions")
        def dashboard():
            page.goto(f"{BASE}/dashboard")
            expect(page.get_by_text("Recent predictions")).to_be_visible()
            page.wait_for_timeout(1400)
            total = page.locator("text=Total predictions").locator("xpath=../..").inner_text()
            assert "3" in total, total
            shot(page, "09-dashboard")

        @step("History: search, filter, view details, delete one, delete all")
        def history():
            page.goto(f"{BASE}/history")
            expect(page.get_by_text("1–3 of 3")).to_be_visible(timeout=8000)
            page.get_by_label("Filter by disease").select_option("cancer")
            expect(page.get_by_text("1–2 of 2")).to_be_visible()
            page.get_by_label("Filter by disease").select_option("")
            page.get_by_placeholder("Search by result, disease or algorithm").fill("malignant")
            expect(page.get_by_text("1–1 of 1")).to_be_visible()
            page.get_by_placeholder("Search by result, disease or algorithm").fill("")
            expect(page.get_by_text("1–3 of 3")).to_be_visible()
            shot(page, "10-history")
            page.get_by_role("button", name="View").first.click()
            expect(page.get_by_role("dialog", name="Prediction details")).to_be_visible()
            shot(page, "11-history-details", full=False)
            page.get_by_role("button", name="Close dialog").click()
            page.get_by_role("button", name=re.compile("^Delete .* prediction from")).first.click()
            page.get_by_role("button", name="Delete prediction").click()
            expect(page.get_by_text("1–2 of 2")).to_be_visible()
            page.get_by_role("button", name="Delete all").click()
            expect(page.get_by_role("dialog", name="Delete all predictions?")).to_be_visible()
            page.get_by_role("button", name="Keep them").click()
            expect(page.get_by_text("1–2 of 2")).to_be_visible()

        @step("Model performance page shows metrics from the evaluation reports")
        def performance():
            page.goto(f"{BASE}/models")
            expect(page.get_by_text("Logistic Regression", exact=True).first).to_be_visible(timeout=8000)
            expect(page.get_by_text("Confusion matrices")).to_be_visible()
            shot(page, "12-model-performance-diabetes")
            page.get_by_role("tab", name="Breast cancer").click()
            expect(page.get_by_text("Support Vector Machine").first).to_be_visible()
            shot(page, "13-model-performance-cancer")

        @step("About page and 404 page")
        def about():
            page.goto(f"{BASE}/about")
            expect(page.get_by_role("heading", name="Meet the Team Behind MedIntel")).to_be_visible()
            shot(page, "14-about")
            page.goto(f"{BASE}/no-such-page")
            expect(page.get_by_text("This page does not exist")).to_be_visible()

        @step("Responsive layout on a phone viewport")
        def mobile():
            m = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
            mp = m.new_page()
            mp.goto(BASE)
            expect(mp.get_by_role("button", name="Open menu")).to_be_visible()
            shot(mp, "15-mobile-landing", full=False)
            mp.goto(f"{BASE}/dashboard")
            expect(mp.get_by_text("Total predictions")).to_be_visible(timeout=10000)
            shot(mp, "16-mobile-dashboard", full=False)
            mp.get_by_role("button", name="Open navigation").click()
            nav_link = mp.get_by_role("navigation", name="App").get_by_role("link", name="Breast cancer")
            expect(nav_link).to_be_visible()
            shot(mp, "17-mobile-nav", full=False)
            nav_link.click()
            expect(mp.get_by_text("Mean Features")).to_be_visible(timeout=8000)
            overflow = mp.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            assert not overflow, "horizontal overflow on mobile"
            m.close()

        for fn in [landing, no_login, old_auth_urls, diabetes_invalid, diabetes_predict, cancer_predict,
                   cancer_missing, dashboard, history, performance, about, mobile]:
            try:
                fn()
            except Exception as exc: 
                print("    ", str(exc)[:600].replace("\n", "\n     "))
                page.screenshot(path=str(SHOTS / "_failure.png"), full_page=True)
                break

        real_errors = [e for e in console_errors if "401" not in e and "Failed to load resource" not in e]
        if real_errors:
            print("\nBrowser console errors:")
            for e in real_errors[:10]:
                print("   ", e[:300])
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} end-to-end steps passed")
    sys.exit(0 if passed == len(results) == 12 and not real_errors else 1)


if __name__ == "__main__":
    main()

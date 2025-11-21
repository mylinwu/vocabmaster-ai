from playwright.sync_api import sync_playwright
import json

def verify_settings_logic(page):
    page.goto("http://localhost:3000/settings")

    # Wait for React to hydrate
    page.wait_for_timeout(1000)

    page.click("text=系统设置")

    # Use a more direct locator for the toggle
    # In System tab, we have a checkbox for "enablePersistence".
    # It's wrapped in a label with class "relative inline-flex items-center cursor-pointer"
    # We can find the input and click its parent (the label).

    # Locate the input that is visible in the DOM (even if sr-only) inside the System tab.
    # Since the other tabs are unmounted, it should be the only checkbox?
    # Actually, "Use Default AI" might still be in DOM if not unmounted properly, but React usually removes it.

    # Let's find the checkbox associated with "持久化存储" by layout if text is problematic?
    # But text seemed to work for "系统设置".

    # Let's try to just click the checkbox using force=True
    checkbox = page.locator("input[type='checkbox']").last
    checkbox.click(force=True)

    # Change Cache Size
    slider = page.locator("input[type='range']")
    slider.fill("100")

    # Click Save
    page.click("text=保存")

    # Check localStorage
    settings = page.evaluate("() => localStorage.getItem('vocabmaster_settings')")
    print(f"LocalStorage settings: {settings}")

    parsed = json.loads(settings)
    state = parsed['state']

    # persistence should be enabled (it was false by default)
    assert state['enablePersistence'] == True
    assert state['cacheSize'] == 100

    print("Settings saved correctly.")

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    try:
        verify_settings_logic(page)
    except Exception as e:
        print(f"Verification logic failed: {e}")
    finally:
        browser.close()

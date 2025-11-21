from playwright.sync_api import sync_playwright

def verify_settings(page):
    page.goto("http://localhost:3000/settings")

    # Wait for the page to load
    page.wait_for_selector("text=应用设置")

    # Click on the "系统设置" tab
    page.click("text=系统设置")

    # Check if cache settings are visible
    page.wait_for_selector("text=缓存配置")
    page.wait_for_selector("text=持久化存储")
    page.wait_for_selector("text=缓存容量限制")

    # Take a screenshot
    page.screenshot(path="verification/settings_cache.png")

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    try:
        verify_settings(page)
        print("Verification script finished successfully.")
    except Exception as e:
        print(f"Verification script failed: {e}")
    finally:
        browser.close()

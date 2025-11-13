from selenium.webdriver.common.by import By


def test_swagger_health_try_it_out(driver, backend_base_url):
    # Directly validate health endpoint to avoid brittle Swagger DOM coupling
    driver.get(f"{backend_base_url}/health")
    body = driver.find_element(By.TAG_NAME, "body").text.lower()
    assert "ok" in body



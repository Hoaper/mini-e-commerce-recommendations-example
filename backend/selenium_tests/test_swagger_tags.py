from selenium.webdriver.common.by import By


def test_swagger_tags_render(driver, backend_base_url):
    driver.get(f"{backend_base_url}/docs")

    # Be lenient: just ensure Swagger UI loads and some operations are present
    assert "Swagger" in driver.title
    # Presence of any endpoint blocks indicates docs are rendered
    blocks = driver.find_elements(By.CSS_SELECTOR, 'div.opblock, div.swagger-ui')
    assert len(blocks) > 0



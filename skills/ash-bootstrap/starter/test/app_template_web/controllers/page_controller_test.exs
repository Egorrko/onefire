defmodule AppTemplateWeb.PageControllerTest do
  use AppTemplateWeb.ConnCase

  import AppTemplate.I18n, only: [t: 1]

  test "GET /", %{conn: conn} do
    conn = get(conn, ~p"/")
    assert html_response(conn, 200) =~ t("home.title")
  end
end

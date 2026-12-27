defmodule AppTemplateWeb.LangTest do
  use AppTemplateWeb.ConnCase, async: true

  import Phoenix.LiveViewTest

  alias Ash.Error.Forbidden
  alias AppTemplate.I18n
  alias AppTemplateWeb.Refusal

  defp page_lang(conn) do
    [lang] =
      conn
      |> get("/")
      |> html_response(200)
      |> LazyHTML.from_document()
      |> LazyHTML.query("html")
      |> LazyHTML.attribute("lang")

    lang
  end

  @tag :two_langs
  test "the choice of the person, else their browser, else the default", %{conn: conn} do
    assert page_lang(conn) == Application.fetch_env!(:app_template, :default_lang)
    assert page_lang(put_req_header(conn, "accept-language", "de, en;q=0.5, ru-RU;q=0.9")) == "ru"

    chosen =
      conn
      |> put_req_header("referer", "http://localhost/dev/vue_demo?a=1")
      |> get("/lang/en")

    assert redirected_to(chosen) == "/dev/vue_demo?a=1"
    assert page_lang(chosen |> recycle() |> put_req_header("accept-language", "ru")) == "en"
  end

  @tag :two_langs
  test "a LiveView refuses in the language of its page", %{conn: conn} do
    {:ok, view, _html} = conn |> put_connect_params(%{"lang" => "ru"}) |> live("/dev/vue_demo")

    assert %{ok: false, error: "символов должно быть не больше 50"} =
             AshLiveVue.Test.act(view, :add_todo, %{text: String.duplicate("x", 51)})
  end

  @tag :two_langs
  test "a refusal by a policy keeps the words of its act" do
    I18n.put("ru")

    assert Refusal.words(Forbidden.exception([]), "forbidden") ==
             "У вас нет прав на это действие."

    assert Refusal.words(Forbidden.exception([]), "Только для админа") ==
             "Только для админа"
  end
end

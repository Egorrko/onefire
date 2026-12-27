defmodule AppTemplateWeb.Lang do
  @moduledoc """
  The language of the person: their choice (the cookie `lang`), else the `Accept-Language` of the
  browser, else the default of the app (`AppTemplate.I18n`). They choose by a plain link,
  `<a href="/lang/ru">`, which brings them back to the page they were on.
  """
  @behaviour Plug

  import Plug.Conn

  alias AppTemplate.I18n

  @year 365 * 24 * 60 * 60

  @impl true
  def init(opts), do: opts

  # the route /lang/:lang
  @impl true
  def call(%{path_params: %{"lang" => lang}} = conn, :choose) do
    conn =
      if lang in I18n.langs(),
        do: put_resp_cookie(conn, "lang", lang, max_age: @year, same_site: "Lax"),
        else: conn

    Phoenix.Controller.redirect(conn, to: back(conn))
  end

  # every request, in the endpoint: the page of an error speaks the language too
  def call(conn, _opts) do
    conn = fetch_cookies(conn)
    I18n.put(Enum.find([conn.cookies["lang"] | accepted(conn)], &(&1 in I18n.langs())))
    conn
  end

  @doc "A LiveView speaks the language of the page that opened its socket (`assets/js/app.js`)."
  def on_mount(:default, _params, _session, socket) do
    if Phoenix.LiveView.connected?(socket),
      do: I18n.put(Phoenix.LiveView.get_connect_params(socket)["lang"])

    {:cont, socket}
  end

  # "ru-RU,ru;q=0.9,en;q=0.8": the best first, "ru-RU" is also "ru"
  defp accepted(conn) do
    conn
    |> get_req_header("accept-language")
    |> Enum.flat_map(&String.split(&1, ","))
    |> Enum.map(&(&1 |> String.trim() |> String.split(";q=")))
    |> Enum.sort_by(&weight/1, :desc)
    |> Enum.flat_map(fn [tag | _] -> [tag, tag |> String.split("-") |> hd()] end)
  end

  defp weight([_tag, q]) do
    case Float.parse(q) do
      {number, _} -> number
      :error -> 0.0
    end
  end

  defp weight(_tag), do: 1.0

  defp back(conn) do
    with [referer | _] <- get_req_header(conn, "referer"),
         %URI{path: "/" <> rest = path, query: query} <- URI.parse(referer),
         false <- String.starts_with?(rest, ["/", "\\"]) do
      if query, do: path <> "?" <> query, else: path
    else
      _ -> "/"
    end
  end
end

defmodule AppTemplate.I18n do
  @moduledoc """
  The words of the app in the language of the person: `t("close")`, `t("demo.left", count: 5)`.

  A language is a file, `priv/i18n/<lang>.json`, the same for the server and the browser
  (`assets/lib/i18n.ts`); a new language is a new file. A param is `%{name}` in the text. A counted
  text is an object of the CLDR forms, chosen by `count`:

      "demo.left": {"one": "%{count} todo left", "other": "%{count} todos left"}

  The language belongs to the process: `AppTemplateWeb.Lang` puts it for a request and for a
  LiveView. Another process (an Oban job, a letter) calls `put/1` itself, or it speaks the default
  one, `config :app_template, :default_lang`.
  """

  # :all, or a list of those the app speaks
  @spoken Application.compile_env(:app_template, :langs, :all)

  @glob Path.expand("../../priv/i18n/*.json", __DIR__)
  @files Path.wildcard(@glob)
  for file <- @files, do: @external_resource(file)

  @words for file <- @files,
             lang = Path.basename(file, ".json"),
             @spoken == :all or lang in @spoken,
             into: %{},
             do: {lang, file |> File.read!() |> Jason.decode!()}
  @langs Map.keys(@words)
  @json Map.new(@words, fn {lang, words} -> {lang, Jason.encode!(words, escape: :html_safe)} end)

  # The form of a number comes from the same Intl.PluralRules as in the browser, asked once, when
  # this module compiles: a rule looks at the last two digits, so 0..199 and a million say it all.
  @script """
  JSON.stringify(process.argv.slice(1).map(lang => {
    const rules = new Intl.PluralRules(lang)
    return [...Array(200).keys(), 1e6].map(n => rules.select(n))
  }))
  """
  {out, 0} = System.cmd("node", ["-p", @script | @langs])
  @forms @langs |> Enum.zip(Enum.map(Jason.decode!(out), &List.to_tuple/1)) |> Map.new()

  @doc "The text of a key. One that no file has is shown as it is."
  def t(key, params \\ []) do
    text =
      case @words[lang()][key] do
        nil -> key
        %{} = forms -> forms[form(params[:count])] || forms["other"]
        text -> text
      end

    Enum.reduce(params, text, fn {name, value}, text ->
      String.replace(text, "%{#{name}}", to_string(value))
    end)
  end

  @doc "The language of this process."
  def lang, do: Process.get(__MODULE__) || default()

  @doc "Sets it; one that has no file is the default."
  def put(lang), do: Process.put(__MODULE__, if(lang in @langs, do: lang, else: default()))

  @doc "The function, speaking in another process the language of this one."
  def carry(fun) do
    lang = lang()

    fn ->
      put(lang)
      fun.()
    end
  end

  def langs, do: @langs

  @doc "All the words of a language."
  def words(lang), do: @words[lang]

  @doc "The words of this process's language, for the page."
  def json, do: @json[lang()]

  @doc "The forms that a counted text has in a language; \"other\" is that of a fraction too."
  def forms(lang), do: Enum.uniq(["other" | Tuple.to_list(@forms[lang])])

  # a new file has no @external_resource yet
  def __mix_recompile__?, do: Path.wildcard(@glob) != @files

  defp default, do: Application.fetch_env!(:app_template, :default_lang)

  defp form(n) when is_integer(n) and n < 0, do: form(-n)
  defp form(n) when is_integer(n) and n < 200, do: elem(@forms[lang()], n)
  defp form(n) when is_integer(n) and rem(n, 1_000_000) == 0, do: elem(@forms[lang()], 200)
  defp form(n) when is_integer(n), do: elem(@forms[lang()], 100 + rem(n, 100))
  defp form(_fraction), do: "other"
end

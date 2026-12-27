defmodule AppTemplate.I18nTest do
  @moduledoc "Every language says the same: the files of `priv/i18n` and the keys that the code names."
  use ExUnit.Case, async: true

  alias AppTemplate.I18n

  @default Application.compile_env!(:app_template, :default_lang)

  test "every language has the keys, the params and the forms of the default one" do
    assert @default in I18n.langs(), "no priv/i18n/#{@default}.json for the default language"
    all = Map.new(I18n.langs(), &{&1, I18n.words(&1)})
    keys = all |> Map.values() |> Enum.flat_map(&Map.keys/1) |> Enum.uniq()

    wrong =
      for {lang, words} <- all,
          key <- keys,
          problem = problem(lang, words[key], all[@default][key]) do
        "#{lang}.json, #{inspect(key)}: #{problem}"
      end

    assert wrong == [], Enum.join(wrong, "\n")
  end

  test "every key that the code names is there" do
    named =
      for file <- Path.wildcard("{lib,dev}/**/*.{ex,heex}"),
          [_, key] <- Regex.scan(~r/(?<![\w.])t\(\s*"([^"]+)"/, File.read!(file)),
          do: {key, file}

    missing = Enum.reject(named, fn {key, _file} -> is_map_key(I18n.words(@default), key) end)
    assert missing == [], "not in priv/i18n: #{inspect(missing)}"
  end

  @tag :two_langs
  test "a counted text takes the form of its number" do
    I18n.put("ru")

    assert Enum.map([1, 2, 5, 21, 111, 1002], &I18n.t("demo.left", count: &1)) == [
             "Осталось 1 дело",
             "Осталось 2 дела",
             "Осталось 5 дел",
             "Осталось 21 дело",
             "Осталось 111 дел",
             "Осталось 1002 дела"
           ]
  end

  defp problem(_lang, nil, _same), do: "missing"
  # the key itself is what is missing, and the default language is told so
  defp problem(_lang, _text, nil), do: nil

  defp problem(lang, text, same) do
    cond do
      is_map(text) != is_map(same) ->
        "counted in one language only"

      is_map(text) and I18n.forms(lang) -- Map.keys(text) != [] ->
        "no form #{inspect(I18n.forms(lang) -- Map.keys(text))}"

      params(text) != params(same) ->
        "params #{inspect(params(text))}, in #{@default}.json #{inspect(params(same))}"

      true ->
        nil
    end
  end

  defp params(%{} = forms), do: forms |> Map.values() |> Enum.join() |> params()

  defp params(text),
    do: ~r/%\{\w+\}/ |> Regex.scan(text) |> List.flatten() |> Enum.uniq() |> Enum.sort()
end

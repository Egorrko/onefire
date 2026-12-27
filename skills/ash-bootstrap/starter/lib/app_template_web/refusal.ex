defmodule AppTemplateWeb.Refusal do
  @moduledoc """
  The words of a refused act in the language of the person (`config :ash_live_vue, error:`).

  A rule of Ash is looked up by its own English text ("is invalid"): one that `priv/i18n` does not
  have stays English until it is added there.
  """
  import AppTemplate.I18n, only: [t: 1, t: 2]

  alias AshLiveVue.Act

  @doc "`refused`: the words of the act for a refusal by a policy, \"forbidden\" when it has none."
  def words(error, refused) do
    case Ash.Error.to_error_class(error) do
      %Ash.Error.Forbidden{} when refused == "forbidden" ->
        t("refused.forbidden")

      %Ash.Error.Forbidden{} ->
        refused

      %Ash.Error.Invalid{errors: [_ | _] = errors} ->
        errors |> Enum.map(&rule/1) |> Enum.uniq() |> Enum.join("; ")

      _failure ->
        t("refused.failed")
    end
  end

  defp rule(%AshLiveVue.NoAct{}), do: t("refused.old_page")
  defp rule(%AshLiveVue.Conflict{}), do: t("refused.conflict")
  defp rule(%AshLiveVue.NoFile{sending?: true}), do: t("refused.file_sending")
  defp rule(%AshLiveVue.NoFile{}), do: t("refused.no_file")
  defp rule(%Ash.Error.Query.NotFound{}), do: t("refused.gone")
  defp rule(%Ash.Error.Changes.Required{}), do: t("is required")
  defp rule(%Ash.Error.Query.Required{}), do: t("is required")

  defp rule(%{message: message} = error) when is_binary(message) and message != "" do
    t(message, for({name, value} <- List.wrap(error.vars), do: {name, shown(value)}))
  end

  defp rule(error), do: Act.words(error, "")

  defp shown(value) when is_binary(value) or is_number(value), do: value
  defp shown(%Decimal{} = value), do: Decimal.to_string(value, :normal)
  defp shown(value), do: inspect(value)
end

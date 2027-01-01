defmodule Mix.Tasks.AppTemplate.TestDb do
  @shortdoc "Prepares the database of the tests, if it is not ready"
  @moduledoc """
  The first step of `mix test`: `ash.setup`, only when the database lacks something. Loading
  every extension to learn that nothing is to be done takes longer than a small test file.

  The database itself is asked, and no mark is kept beside it: it exists, and its
  `schema_migrations` has every file of `priv/repo/migrations`. So a dropped database, a new
  migration, another branch in the same folder, a partition (`MIX_TEST_PARTITION`) and the
  database of a copy (`DATABASE_SUFFIX`) need no care of their own. Anything unclear goes to
  `ash.setup`, and its error is the one you see.

  Like `ash.setup`, it does not notice that a migration which has already run was edited or
  deleted: `MIX_ENV=test mix ash.reset` builds the database anew.

      mix app_template.test_db
  """
  use Mix.Task
  # asks the database through Ecto, calls no part of the product
  use Boundary, top_level?: true, deps: []

  alias AshPostgres.Mix.Helpers

  @impl true
  def run(_args) do
    # compiles too, as ash.setup does
    Mix.Task.run("app.config")
    repos = Mix.Ecto.parse_repo([])

    if repos == [] or not Enum.all?(repos, &ready?/1) do
      Mix.Task.run("ash.setup", ["--quiet"])
    end

    :ok
  end

  defp ready?(repo) do
    # the migrations of tenants are counted in the schema of each tenant: left to ash.setup
    no_files?(Helpers.tenant_migrations_path([], repo)) and
      repo.__adapter__().storage_status(repo.config()) == :up and migrated?(repo)
  end

  defp no_files?(path), do: path |> Path.join("**/*.exs") |> Path.wildcard() == []

  defp migrated?(repo) do
    path = Helpers.migrations_path([], repo)

    {:ok, migrations, _started} =
      Ecto.Migrator.with_repo(repo, &Ecto.Migrator.migrations(&1, path))

    Enum.all?(migrations, fn {status, _version, _name} -> status == :up end)
  end
end

LiveVueContract.Coverage.start()
# a message or an async result a test waits for comes within 2 s, not ExUnit's 100 ms: on a
# loaded machine (parallel sessions, a full run) a message, a LiveView's start_async and a
# sandbox connection come later and fail tests that pass alone; render_async takes the same
# default
# an app in one language (config :app_template, langs:) has nothing to choose from
one_lang = if ["en", "ru"] -- AppTemplate.I18n.langs() == [], do: [], else: [:two_langs]
ExUnit.start(assert_receive_timeout: 2_000, exclude: one_lang)
Ecto.Adapters.SQL.Sandbox.mode(AppTemplate.Repo, :manual)

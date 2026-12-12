defmodule Tofu.Admin.HTML do
  @moduledoc """
  Renders the admin pages from the templates in `templates/`.
  """

  require EEx

  @templates Path.join(__DIR__, "templates")

  EEx.function_from_file(:defp, :layout, Path.join(@templates, "layout.html.eex"), [:main])
  EEx.function_from_file(:defp, :config_main, Path.join(@templates, "config.html.eex"), [:fields])
  EEx.function_from_file(:defp, :stat_main, Path.join(@templates, "stat.html.eex"), [:nodes])

  def config(fields), do: layout(config_main(fields))

  @doc """
  Renders text sections for each node, given as
  `[%{name: name, sections: [{heading, text}]}]`.
  """
  def stat(nodes), do: layout(stat_main(nodes))

  defp escape(text), do: Plug.HTML.html_escape(text)
end

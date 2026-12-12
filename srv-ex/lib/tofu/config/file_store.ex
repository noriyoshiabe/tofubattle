defmodule Tofu.Config.FileStore do
  @moduledoc """
  Keeps the settings in the JSON file given by the `:config_file` setting.
  """

  @behaviour Tofu.Config.Store

  @impl true
  def load do
    with {:ok, data} <- File.read(path()),
         {:ok, config} <- JSON.decode(data) do
      {:ok, config}
    else
      {:error, :enoent} -> :not_found
      {:error, reason} -> {:error, reason}
    end
  end

  @impl true
  def save(config) do
    path = path()
    tmp_path = path <> ".tmp"

    # Write to another file and rename it, so that a crash while writing never
    # leaves a broken file behind.
    with :ok <- File.mkdir_p(Path.dirname(path)),
         :ok <- File.write(tmp_path, JSON.encode!(config)) do
      File.rename(tmp_path, path)
    end
  end

  defp path, do: Application.fetch_env!(:tofu, :config_file)
end

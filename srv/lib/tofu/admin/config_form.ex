defmodule Tofu.Admin.ConfigForm do
  @moduledoc """
  The form on the admin page to edit `Tofu.Config`.
  """

  @fields [
    {"Player.Speed.Default", ["player", "speed", "default"], 10, 100, 5},
    {"Player.Speed.Down", ["player", "speed", "down"], 10, 100, 5},
    {"Player.Speed.Up", ["player", "speed", "up"], 10, 100, 5},
    {"Shot.Speed.Default", ["shot", "speed", "default"], 10, 100, 5},
    {"Shot.Speed.Down", ["shot", "speed", "down"], 10, 100, 5},
    {"Shot.Speed.Up", ["shot", "speed", "up"], 10, 100, 5},
    {"AutoFire.Interval", ["autoFire", "interval"], 50, 500, 25},
    {"AutoRecovery.Interval", ["autoRecovery", "interval"], 50, 1000, 25},
    {"MovingCycle.Knife", ["movingCycle", "knife"], 1000, 100_000, 1000}
  ]

  def fields(config) do
    for {label, path, min, max, step} <- @fields do
      %{
        label: label,
        name: name(label),
        min: min,
        max: max,
        step: step,
        value: get_in(config, path)
      }
    end
  end

  @doc """
  Returns `config` updated with the posted form. A field missing from the
  form or not an integer keeps its value.
  """
  def apply(config, params) do
    Enum.reduce(@fields, config, fn {label, path, _min, _max, _step}, config ->
      case Integer.parse(params[name(label)] || "") do
        {value, ""} -> put_in(config, path, value)
        _ -> config
      end
    end)
  end

  defp name(label), do: String.replace(label, ".", "_")
end

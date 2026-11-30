-- @description LowTide CE-3B - Insert on Selected Tracks
-- @version 1.0.0
-- @author HGTech
-- @links
--   Website https://hgtech.info
-- @about
--   # LowTide CE-3B — Quick Track Insert Action
--   Inserts **LowTide CE-3B Bass Chorus Ensemble** onto every selected track in REAPER.
--   Prefers the native **VST3: LowTide CE-3B (HGTech)** plugin if installed, and automatically
--   falls back to the ReaPack **JS: LowTide CE-3B Bass Chorus Ensemble** effect otherwise.
-- @changelog
--   Initial ReaPack release (v1.0.0).

local function insert_lowtide(track)
  -- Try native VST3 first
  local fx_idx = reaper.TrackFX_AddByName(track, "VST3: LowTide CE-3B (HGTech)", false, -1)
  if fx_idx < 0 then
    fx_idx = reaper.TrackFX_AddByName(track, "LowTide CE-3B", false, -1)
  end
  -- Fallback to ReaPack JSFX
  if fx_idx < 0 then
    fx_idx = reaper.TrackFX_AddByName(track, "JS:LowTide CE-3B Bass Chorus Ensemble", false, -1)
  end
  return fx_idx
end

local count = reaper.CountSelectedTracks(0)
if count == 0 then
  reaper.ShowMessageBox("Please select one or more tracks to insert LowTide CE-3B.", "LowTide CE-3B", 0)
  return
end

reaper.Undo_BeginBlock()
local inserted = 0
local last_track, last_fx = nil, -1

for i = 0, count - 1 do
  local tr = reaper.GetSelectedTrack(0, i)
  local fx = insert_lowtide(tr)
  if fx >= 0 then
    inserted = inserted + 1
    last_track = tr
    last_fx = fx
  end
end

if last_track and last_fx >= 0 then
  reaper.TrackFX_Show(last_track, last_fx, 3) -- Open floating FX window
elseif inserted == 0 then
  reaper.ShowMessageBox(
    "LowTide CE-3B was not found.\nInstall the JSFX via ReaPack or install LowTide CE-3B.vst3 and re-scan VSTs.",
    "LowTide CE-3B",
    0
  )
end

reaper.Undo_EndBlock("Insert LowTide CE-3B on selected tracks", -1)

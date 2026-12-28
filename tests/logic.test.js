// Run with `node tests/logic.test.js`.
const assert = require("node:assert/strict")
const test = require("node:test")
const Logic = require("../Logic.js")

test("entries orders regular workspaces by id and special ones by name", () => {
  const got = Logic.entries([
    { id: 3, name: "Notes" },
    { id: -98, name: "special:scratchpad" },
    { id: 1, name: "Home" },
    { id: -97, name: "special:music" },
    { id: 2, name: "2" },
  ], true)
  assert.deepEqual(got, { normal: [1, 2, 3], special: [-97, -98] })
})

test("entries hides special workspaces when asked", () => {
  const got = Logic.entries([{ id: 1, name: "1" }, { id: -98, name: "special:scratchpad" }], false)
  assert.deepEqual(got, { normal: [1], special: [] })
})

test("entries skips half-created and duplicate workspaces", () => {
  const got = Logic.entries([{ id: 0, name: "x" }, { id: 2 }, { id: 2 }, null, { id: NaN }], true)
  assert.deepEqual(got.normal, [2])
})

test("label shows Hyprland's name, or the number for an unnamed workspace", () => {
  assert.equal(Logic.label(1, "Home", false, false), "Home")
  assert.equal(Logic.label(4, "4", false, false), "4")
  assert.equal(Logic.label(4, "", false, false), "4")
  assert.equal(Logic.label(1, "Home", true, false), "1 Home")
  assert.equal(Logic.label(4, "4", true, false), "4")
  assert.equal(Logic.label(-98, "special:scratchpad", false, false), "scratchpad")
})

test("label fits a vertical bar", () => {
  assert.equal(Logic.label(3, "Notes", false, true), "3")
  assert.equal(Logic.label(-98, "special:scratchpad", false, true), "S")
})

test("title names a workspace in full", () => {
  assert.equal(Logic.title(1, "Home"), "1 · Home")
  assert.equal(Logic.title(5, "5"), "Workspace 5")
  assert.equal(Logic.title(-98, "special:scratchpad"), "scratchpad")
})

test("neighbour steps and wraps", () => {
  assert.equal(Logic.neighbour([1, 2, 5], 2, 1), 5)
  assert.equal(Logic.neighbour([1, 2, 5], 5, 1), 1)
  assert.equal(Logic.neighbour([1, 2, 5], 1, -1), 5)
  assert.equal(Logic.neighbour([1, 2, 5], 9, 1), 1)
  assert.equal(Logic.neighbour([], 1, 1), 0)
})

test("previewMode falls back to capture", () => {
  assert.equal(Logic.previewMode("icons"), "icons")
  assert.equal(Logic.previewMode("off"), "off")
  assert.equal(Logic.previewMode("nonsense"), "capture")
  assert.equal(Logic.previewMode(undefined), "capture")
})

test("logicalMonitor divides by scale and swaps a rotated monitor", () => {
  assert.deepEqual(Logic.logicalMonitor({ x: 0, y: 0, width: 3840, height: 2160, scale: 1.5 }),
    { x: 0, y: 0, width: 2560, height: 1440 })
  assert.deepEqual(Logic.logicalMonitor({ x: 10, y: 0, width: 1920, height: 1080, scale: 1, transform: 1 }),
    { x: 10, y: 0, width: 1080, height: 1920 })
  assert.equal(Logic.logicalMonitor(null), null)
})

test("previewLayout keeps drawable windows, floating last, capped", () => {
  const clients = [
    { address: "0xa", at: [0, 0], size: [100, 100], floating: true, class: "pavucontrol" },
    { address: "0xb", at: [100, 0], size: [200, 100], floating: false, class: "ghostty" },
    { address: "0xc", at: [0, 0], size: [0, 0] },
    { address: "0xd", at: [0, 0], size: [10, 10], hidden: true },
    { address: "0xe", at: [0, 0], size: [10, 10], mapped: false },
    { address: "0xf" },
  ]
  const got = Logic.previewLayout(clients, 12)
  assert.deepEqual(got.map(w => w.address), ["0xb", "0xa"])
  assert.equal(got[0].cls, "ghostty")
  assert.equal(Logic.previewLayout(clients, 1).length, 1)
})

test("pillGeometry insets the pill on the bar's cross axis", () => {
  const buttons = [{ id: 1, x: 0, y: 0, width: 40, height: 30 }, { id: 2, x: 44, y: 0, width: 60, height: 30 }]
  assert.deepEqual(Logic.pillGeometry(buttons, 2, false, 4), { visible: true, x: 44, y: 4, width: 60, height: 22 })
  assert.deepEqual(Logic.pillGeometry(buttons, 1, true, 4), { visible: true, x: 4, y: 0, width: 32, height: 30 })
  assert.equal(Logic.pillGeometry(buttons, 7, false, 4).visible, false)
})

test("address compares Hyprland's and Quickshell's forms", () => {
  assert.equal(Logic.address("0x5DBE17026020"), "5dbe17026020")
  assert.equal(Logic.address("5dbe17026020"), "5dbe17026020")
  assert.equal(Logic.address(undefined), "")
})

test("hyprState reads workspaces, focus, specials and window placement", () => {
  const state = Logic.hyprState(
    [
      { id: 2, name: "Web", windows: 1, monitor: "DP-1" },
      { id: -98, name: "special:scratchpad", windows: 2, monitor: "DP-1" },
      { id: 1, name: "1", windows: 0, monitor: "HDMI-A-1" },
      { id: 0, name: "half-made" },
    ],
    [
      { name: "DP-1", x: 0, y: 0, width: 2560, height: 1440, scale: 1.25, transform: 0, focused: true,
        activeWorkspace: { id: 2, name: "Web" }, specialWorkspace: { id: -98, name: "special:scratchpad" } },
      { name: "HDMI-A-1", x: 2048, y: 0, width: 1920, height: 1080, scale: 1, focused: false,
        activeWorkspace: { id: 1, name: "1" }, specialWorkspace: { id: 0, name: "" } },
      { name: "off", disabled: true, focused: false, activeWorkspace: { id: 9 } },
    ],
    [{ address: "0xAB", workspace: { id: 2, name: "Web" } }, { address: "0xcd" }]
  )
  assert.deepEqual(state.workspaces.map(w => w.id), [2, -98, 1])
  assert.equal(state.workspaces[0].windows, 1)
  assert.equal(state.focusedId, 2)
  assert.equal(state.focusedMonitor, "DP-1")
  assert.deepEqual(state.activeIds, [2, 1])
  assert.deepEqual(state.elsewhereIds, [1])
  assert.deepEqual(state.openSpecials, ["special:scratchpad"])
  assert.deepEqual(Object.keys(state.monitors), ["DP-1", "HDMI-A-1"])
  assert.equal(state.monitors["DP-1"].scale, 1.25)
  assert.deepEqual(state.windowWorkspace, { ab: 2 })
  assert.equal(state.clients.length, 1)
})

test("hyprState gives special workspaces an id when Hyprland (0.57+) doesn't", () => {
  const scratchpad = { address: "special:scratchpad", type: "special", name: "special:scratchpad" }
  const minimized = { address: "special:minimized", type: "special", name: "special:minimized" }
  const read = () => Logic.hyprState(
    [{ id: 1, type: "normal", name: "Home", windows: 1 }, { ...scratchpad, windows: 2 }, { ...minimized, windows: 1 }],
    [{ name: "DP-1", focused: true, activeWorkspace: { id: 1, name: "Home" }, specialWorkspace: scratchpad }],
    [{ address: "0xab", workspace: { ...scratchpad } }, { address: "0xcd", workspace: { ...minimized } }]
  )
  const state = read()
  const [home, pad, min] = state.workspaces.map(w => w.id)
  assert.equal(home, 1)
  assert.ok(pad < 0 && min < 0 && pad !== min)
  assert.deepEqual(read().workspaces.map(w => w.id), [home, pad, min])
  assert.deepEqual(Logic.entries(state.workspaces, true), { normal: [1], special: [min, pad] })
  assert.deepEqual(state.windowWorkspace, { ab: pad, cd: min })
  assert.equal(state.clients[0].workspace.id, pad)
  assert.deepEqual(state.openSpecials, ["special:scratchpad"])
})

test("hyprState survives missing or broken input", () => {
  const state = Logic.hyprState(undefined, null, "nope")
  assert.deepEqual(state.workspaces, [])
  assert.equal(state.focusedId, 0)
})

test("urgentIds marks workspaces with urgent windows, not the visited ones", () => {
  const where = { a: 2, b: 3, c: 3, d: 1, e: -9 }
  const urgent = { a: true, b: true, c: true, d: true, e: true, gone: true }
  assert.deepEqual(Logic.urgentIds(urgent, where, [1]), [2, 3, -9])
  assert.deepEqual(Logic.urgentIds(urgent, where, [1, -9]), [2, 3])
  assert.deepEqual(Logic.urgentIds({ a: false }, where, [1]), [])
})

test("withoutVisited forgets the urgent windows on a visited workspace", () => {
  const where = { a: 2, b: -9, c: -9 }
  assert.deepEqual(Logic.withoutVisited({ a: true, b: true, c: true, new: true }, where, [1, -9]), { a: true, new: true })
  assert.equal(Logic.withoutVisited({ a: true, new: true }, where, [1, -9]), null)
})

test("hyprState knows the special workspace open on the focused monitor", () => {
  const pad = { address: "special:scratchpad", type: "special", name: "special:scratchpad" }
  const none = { address: "", type: "", name: "" }
  const read = (focused, other) => Logic.hyprState([{ ...pad, windows: 1 }], [
    { name: "A", focused: true, activeWorkspace: { id: 1 }, specialWorkspace: focused },
    { name: "B", activeWorkspace: { id: 2 }, specialWorkspace: other }
  ], [])
  const state = read(pad, none)
  assert.equal(state.focusedSpecialId, state.workspaces[0].id)
  assert.equal(read(none, pad).focusedSpecialId, 0)
  assert.equal(read({ id: 0, name: "" }, none).focusedSpecialId, 0)
})

test("layoutStatus reads a layout's name, or a sketch and a label", () => {
  assert.deepEqual(Logic.layoutStatus("dwindle\n"), { sketch: "1 1:2", label: "Tiling" })
  assert.deepEqual(Logic.layoutStatus("1 2:3\tWork\n"), { sketch: "1 2:3", label: "Work" })
  assert.deepEqual(Logic.layoutStatus("custom"), { sketch: "custom", label: "" })
  assert.deepEqual(Logic.layoutStatus(""), { sketch: "", label: "" })
})

test("layoutSketch turns columns into rectangles", () => {
  assert.deepEqual(Logic.layoutSketch("1 3:2"), [
    { x: 0, y: 0, width: 0.25, height: 1 },
    { x: 0.25, y: 0, width: 0.75, height: 0.5 },
    { x: 0.25, y: 0.5, width: 0.75, height: 0.5 }
  ])
  for (const glyph of ["", "x", "0", "1:0", "1:99", Logic.layoutStatus("floating").sketch])
    assert.deepEqual(Logic.layoutSketch(glyph), [])
})

test("contrast follows WCAG, so text on the pill can be chosen", () => {
  const white = { r: 1, g: 1, b: 1 }
  const black = { r: 0, g: 0, b: 0 }
  const paleBlue = { r: 0.54, g: 0.71, b: 0.98 }
  const deepBlue = { r: 0.13, g: 0.35, b: 0.62 }
  assert.equal(Math.round(Logic.contrast(white, black)), 21)
  assert.ok(Logic.contrast(paleBlue, black) > Logic.contrast(paleBlue, white))
  assert.ok(Logic.contrast(deepBlue, white) > Logic.contrast(deepBlue, black))
})

test("dropIndex counts the buttons before the drop point", () => {
  assert.equal(Logic.dropIndex([10, 50, 90], 5), 0)
  assert.equal(Logic.dropIndex([10, 50, 90], 60), 2)
  assert.equal(Logic.dropIndex([10, 50, 90], 200), 3)
})

// Replays a plan on a map of id -> name, failing if two workspaces would
// ever share an id.
function replay(names, steps) {
  const ws = new Map(Object.entries(names).map(([id, n]) => [Number(id), n]))
  for (const [from, to] of steps) {
    assert.ok(ws.has(from), `no workspace ${from}`)
    assert.ok(!ws.has(to), `id ${to} is taken`)
    ws.set(to, ws.get(from))
    ws.delete(from)
  }
  return [...ws.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1])
}

test("reorderPlan moves a workspace without id clashes", () => {
  const names = { 1: "a", 2: "b", 3: "c", 4: "d" }
  assert.deepEqual(replay(names, Logic.reorderPlan([1, 2, 3, 4], 4, 1)), ["a", "d", "b", "c"])
  assert.deepEqual(replay(names, Logic.reorderPlan([1, 2, 3, 4], 1, 3)), ["b", "c", "d", "a"])
  assert.deepEqual(replay(names, Logic.reorderPlan([4, 1, 3, 2], 2, 0)), ["b", "a", "c", "d"])
  assert.deepEqual(Logic.reorderPlan([1, 2, 3], 2, 1), [])
  assert.deepEqual(Logic.reorderPlan([1, 2, 3], 9, 0), [])
})

test("reorderPlan keeps gaps in the ids", () => {
  const plan = Logic.reorderPlan([1, 3, 7], 7, 0)
  assert.deepEqual(replay({ 1: "a", 3: "b", 7: "c" }, plan), ["c", "a", "b"])
  assert.ok(plan.every(([, to]) => to === 8 || to === 9 || to === 10 || [1, 3, 7].includes(to)))
})

test("renumberScript fills the template, defaulting to change_id", () => {
  assert.equal(Logic.renumberScript([[4, 5], [5, 1]], ""),
    'hl.dispatch(hl.dsp.workspace.change_id({ workspace = "4", id = 5 }))\n'
    + 'hl.dispatch(hl.dsp.workspace.change_id({ workspace = "5", id = 1 }))')
  assert.equal(Logic.renumberScript([[2, 9]], "require('hypr.workspaces').renumber({from}, {to})"),
    "require('hypr.workspaces').renumber(2, 9)")
})

test("nextId is one past the last workspace", () => {
  assert.equal(Logic.nextId([1, 2, 5]), 6)
  assert.equal(Logic.nextId([]), 1)
})

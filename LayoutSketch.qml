import QtQuick
import qs.Commons

// A layout, drawn small: a row of columns, each cut into rows, from what
// Logic.layoutSketch reads out of a sketch like "1:2 2" (a narrow column of
// two windows beside a wide one).
Item {
  id: sketch

  // [{ x, y, width, height }], each 0..1 of the whole.
  property var cells: []
  property color color: "white"
  readonly property real gap: Math.max(1, Style.space(1))

  Repeater {
    model: sketch.cells

    // Edges are rounded rather than sizes, so the gaps all come out the same.
    Rectangle {
      required property var modelData
      readonly property real endX: Math.round((modelData.x + modelData.width) * (sketch.width + sketch.gap))
      readonly property real endY: Math.round((modelData.y + modelData.height) * (sketch.height + sketch.gap))
      x: Math.round(modelData.x * (sketch.width + sketch.gap))
      y: Math.round(modelData.y * (sketch.height + sketch.gap))
      width: Math.max(1, endX - x - sketch.gap)
      height: Math.max(1, endY - y - sketch.gap)
      radius: 1
      color: sketch.color
    }
  }
}

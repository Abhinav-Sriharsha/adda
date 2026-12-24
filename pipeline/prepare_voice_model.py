"""Adds one output to the Kokoro model: how long each sound lasts. The weights are untouched.
With it, a script can be spoken in one breath and captions follow the real words."""
import pathlib, onnx
from onnx import TensorProto, helper

here = pathlib.Path(__file__).resolve().parent.parent / "models"
source, target = here / "kokoro-v1.0.onnx", here / "kokoro-timed.onnx"
if not target.exists():
    model = onnx.load(str(source)); inner = "/encoder/Cast_output_0"
    assert any(inner in n.output for n in model.graph.node), "unexpected model layout"
    model.graph.node.append(helper.make_node("Identity", [inner], ["duration"]))
    model.graph.output.append(helper.make_tensor_value_info("duration", TensorProto.INT64, None))
    onnx.save(model, str(target))
print("voice model ready")

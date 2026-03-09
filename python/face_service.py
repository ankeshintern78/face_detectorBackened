from flask import Flask, request, jsonify
import face_recognition
import numpy as np
import base64
import cv2

app = Flask(__name__)


def base64_to_image(base64_string):

    img_data = base64.b64decode(base64_string.split(",")[1])
    np_arr = np.frombuffer(img_data, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

    return img


@app.route("/extract", methods=["POST"])
def extract():

    data = request.json
    image = data["image"]

    img = base64_to_image(image)

    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    encodings = face_recognition.face_encodings(rgb)

    if len(encodings) == 0:
        return jsonify({"error": "No face detected"}), 400

    encoding = encodings[0].tolist()

    return jsonify({
        "encoding": encoding
    })


if __name__ == "__main__":
    app.run(port=5000)
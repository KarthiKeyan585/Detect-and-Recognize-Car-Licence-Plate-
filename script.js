const imageInput = document.getElementById("imageInput");
const image = document.getElementById("image");
const canvas = document.getElementById("canvas");
const result = document.getElementById("plateText");

// Load selected image
imageInput.addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (!file) return;

    image.src = URL.createObjectURL(file);

    image.onload = function () {
        canvas.width = image.width;
        canvas.height = image.height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0);
    };
});

// Detect and recognize license plate
async function detectPlate() {

    if (typeof cv === "undefined") {
        alert("OpenCV.js is still loading.");
        return;
    }

    result.innerHTML = "Detecting...";

    let src = cv.imread(image);
    let gray = new cv.Mat();
    let blur = new cv.Mat();
    let edges = new cv.Mat();

    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, blur, new cv.Size(5, 5), 0);
    cv.Canny(blur, edges, 100, 200);

    let contours = new cv.MatVector();
    let hierarchy = new cv.Mat();

    cv.findContours(
        edges,
        contours,
        hierarchy,
        cv.RETR_TREE,
        cv.CHAIN_APPROX_SIMPLE
    );

    let plateRect = null;

    for (let i = 0; i < contours.size(); i++) {

        let cnt = contours.get(i);
        let rect = cv.boundingRect(cnt);

        let ratio = rect.width / rect.height;

        if (ratio > 2 && ratio < 6 &&
            rect.width > 100 &&
            rect.height > 25) {

            plateRect = rect;
            break;
        }
    }

    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);

    if (plateRect) {

        ctx.strokeStyle = "red";
        ctx.lineWidth = 3;
        ctx.strokeRect(
            plateRect.x,
            plateRect.y,
            plateRect.width,
            plateRect.height
        );

        let plateCanvas = document.createElement("canvas");
        plateCanvas.width = plateRect.width;
        plateCanvas.height = plateRect.height;

        let pctx = plateCanvas.getContext("2d");

        pctx.drawImage(
            image,
            plateRect.x,
            plateRect.y,
            plateRect.width,
            plateRect.height,
            0,
            0,
            plateRect.width,
            plateRect.height
        );

        result.innerHTML = "Reading plate...";

        const {
            data: { text }
        } = await Tesseract.recognize(
            plateCanvas,
            "eng"
        );

        result.innerHTML = text.trim();

    } else {

        result.innerHTML = "License plate not detected.";

    }

    src.delete();
    gray.delete();
    blur.delete();
    edges.delete();
    contours.delete();
    hierarchy.delete();
}

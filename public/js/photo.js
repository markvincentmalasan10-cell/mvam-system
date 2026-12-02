window.readRecordPhoto = async function (input) {
    const file = input.files[0];
    if (!file) return null;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
        throw new Error("Choose a PNG, JPEG, or WebP image under 2 MB");
    }
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Could not read photo"));
        reader.readAsDataURL(file);
    });
};

window.showRecordPhoto = function (image, source) {
    image.hidden = !source;
    if (source) image.src = source;
    else image.removeAttribute("src");
};

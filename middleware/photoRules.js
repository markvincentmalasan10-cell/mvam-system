function validatePhoto(req, res, next) {
    if (!["POST", "PUT"].includes(req.method) || req.body?.photo === undefined || req.body.photo === "") return next();

    const photo = req.body.photo;
    if (typeof photo !== "string" || photo.length > 2_800_000 || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)) {
        return res.status(400).json({ message: "Choose a PNG, JPEG, or WebP photo under 2 MB" });
    }

    next();
}

module.exports = validatePhoto;

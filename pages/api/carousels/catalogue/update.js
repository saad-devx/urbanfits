import ConnectDB from "@/utils/connect_db";
import CatalogueCarousel from "@/models/catalogue_carousel";
import StandardApi from "@/middlewares/standard_api";
import axios from "axios";

const UpdateCatalogueCarousel = async (req, res) => StandardApi(req, res, { method: "POST", verify_admin: true }, async () => {
    const { slides } = req.body;
    if (!slides?.length) return res.status(400).json({ success: false, msg: "The slides array can't be empty." });
    await ConnectDB();

    const oldCarousel = await CatalogueCarousel.findOne({}).lean();
    if (oldCarousel) {
        // slides the admin kept still point at their stored images, only the ones that
        // were replaced or removed are dropped from the bucket
        const keptImages = new Set(slides.flatMap(slide => [slide.image1, slide.image2]));
        for (let [index, slide] of oldCarousel.slides.entries()) {
            for (const image of [slide.image1, slide.image2]) {
                if (keptImages.has(image)) continue
                try {
                    await axios.put(`${process.env.NEXT_PUBLIC_HOST}/api/S3/delete-object?object_url=${image.substring(1)}`)
                    console.log(`An image of slide #${index} deleted successfully.`)
                } catch (e) { console.log("Error deleting an S3 object: ", e) }
            }
        }
    }

    const carousel = await CatalogueCarousel.findOneAndUpdate({}, { slides }, { upsert: true, lean: true, new: true });
    res.status(200).json({
        success: true,
        msg: "The carousel updated successfully.",
        carousel
    })
})
export default UpdateCatalogueCarousel;
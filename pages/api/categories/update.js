import ConnectDB from "@/utils/connect_db"
import Category from "@/models/category"
import { categoryFilter, cascadePaths } from "@/utils/category-tree"
import StandardApi from "@/middlewares/standard_api";

const getCategories = async (req, res) => StandardApi(req, res, { method: "PUT", verify_admin: true }, async () => {
    await ConnectDB()
    const currentCategory = await Category.findById(req.body._id)
    if (!currentCategory) return res.status(404).json({ success: false, msg: "Category with the provided id does not exist." })

    let parent = null
    if (req.body.parent) {
        parent = await Category.findOne(categoryFilter(req.body.parent))
        if (!parent) return res.status(400).json({ success: false, msg: "Invalid parent id" })
        if (parent.path.startsWith(currentCategory.path)) return res.status(400).json({ success: false, msg: "A category can't be placed inside itself or one of its own children." })
    }
    const slug = req.body.slug || currentCategory.slug
    const path = parent ? `${parent.path}${slug}` : slug

    const duplicate = await Category.findOne({
        _id: { $ne: currentCategory._id },
        $or: [
            { path },
            { parent: parent?._id || null, $or: [{ "name.en": req.body.name?.en }, { "name.ar": req.body.name?.ar }] }
        ]
    })
    if (duplicate) return res.status(400).json({ success: false, msg: "A category with this name or slug already exists at the same level" })

    const category = await Category.findByIdAndUpdate(req.body._id, {
        ...req.body,
        parent: parent?._id || null,
        path
    }, { new: true })

    // both sides of the parent <-> children relation have to stay in sync on a re-parent
    if (String(currentCategory.parent) !== String(category.parent)) {
        if (currentCategory.parent) await Category.findByIdAndUpdate(currentCategory.parent, { $pull: { children: category._id } })
        if (category.parent) await Category.findByIdAndUpdate(category.parent, { $addToSet: { children: category._id } })
    }
    await cascadePaths(category)

    const restCategories = await Category.find().sort({ path: 1 }).populate('parent')
    res.status(200).json({
        success: true,
        msg: `category with id '${req.body._id} updated succesfully!'`,
        category,
        categories: restCategories
    })
})
export default getCategories

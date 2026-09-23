import ConnectDB from "@/utils/connect_db";
import Category from "@/models/category";
import { categoryFilter } from "@/utils/category-tree";
import StandardApi from "@/middlewares/standard_api";

const CreateProducts = async (req, res) => StandardApi(req, res, { method: "POST", verify_admin: true }, async () => {
    const { name, slug } = req.body;
    if (!name?.en || !name?.ar || !slug) return res.status(400).json({ success: false, msg: "Category name (English & Arabic) and slug are required" })

    await ConnectDB()
    let parent = null
    if (req.body.parent) {
        parent = await Category.findOne(categoryFilter(req.body.parent))
        if (!parent) return res.status(400).json({ success: false, msg: "Invalid parent id" })
    }
    // branches of the tree are independent, so a name or a slug only has to be unique
    // among siblings. The full path is what identifies a category across the whole tree.
    const path = parent ? `${parent.path}${slug}` : slug

    const duplicate = await Category.findOne({
        $or: [
            { path },
            { parent: parent?._id || null, $or: [{ "name.en": name.en }, { "name.ar": name.ar }] }
        ]
    })
    if (duplicate) return res.status(400).json({ success: false, msg: "A category with this name or slug already exists at the same level" })

    const category = await Category.create({ ...req.body, parent: parent?._id, path })
    if (parent) await Category.findByIdAndUpdate(parent._id, { $addToSet: { children: category._id } })

    const restCategories = await Category.find().sort({ path: 1 }).populate('parent')
    res.status(200).json({
        success: true,
        msg: `${category.name.en} created successfully.`,
        category,
        categories: restCategories
    })
})
export default CreateProducts

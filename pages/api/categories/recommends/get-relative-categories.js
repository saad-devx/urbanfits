import ConnectDB from "@/utils/connect_db"
import Category from "@/models/category"
import Product from "@/models/product"
import { categoryFilter } from "@/utils/category-tree"
import StandardApi from "@/middlewares/standard_api"

const GetRelativeCategories = async (req, res) => StandardApi(req, res, { verify_admin: false, verify_user: false }, async () => {
    const { category_id } = req.query
    if (!category_id) return res.status(405).json({ success: false, msg: "Category id must be a valid one. Query parameters: category_id" })
    await ConnectDB()

    function countOccurrences(str, target) {
        const regex = new RegExp(target, 'g');
        const matches = str.match(regex);
        return matches ? matches.length : 0;
    }

    const respectedCategory = await Category.findOne(categoryFilter(category_id))
        .populate("children")
        .populate("parent")
    if (!respectedCategory) return res.status(404).json({ success: false, msg: "Category with provided id does not exists." })

    // root categories stand in whenever a category has no relatives of its own to show
    const rootCategories = await Category.find({ parent: null, slug: { $ne: "default/" } }).limit(5)
    const fallbackCategories = rootCategories.map(categ => categ._id)

    let relativeCategories = [...(respectedCategory?.children?.length ? respectedCategory?.children.map(categ => categ._id) : [])]

    if (countOccurrences(respectedCategory.path || "", "/") <= 1) {
        relativeCategories = relativeCategories.concat(fallbackCategories)
    }
    else if (relativeCategories.length < 5) {
        if (respectedCategory?.parent && respectedCategory?.parent?.children.length > 1) {
            let siblings = respectedCategory?.parent?.children?.filter(c => c._id.toString() !== respectedCategory._id.toString())
            relativeCategories = relativeCategories.concat(siblings.map(sib => sib._id), respectedCategory.parent._id)
        } else relativeCategories = relativeCategories.concat(fallbackCategories)
    }

    if (relativeCategories.length < 5) relativeCategories = relativeCategories.concat(fallbackCategories)

    const relativeCategsSet = new Set(relativeCategories.map(categ => categ.toString()))
    const relativeCategsSetArray = Array.from(relativeCategsSet).filter(c => c !== respectedCategory._id.toString())
    const finalRelativeCategories = await Category.find({ _id: { $in: relativeCategsSetArray } }).sort({ path: 1 }).limit(5)

    const latestArrivals = await Product.find({})
        .sort({ createdAt: -1 })
        .limit(6)

    res.status(200).json({
        success: true,
        msg: '',
        count: finalRelativeCategories.length,
        relative_categories: finalRelativeCategories,
        latest_arrivals: latestArrivals
    })
})
export default GetRelativeCategories

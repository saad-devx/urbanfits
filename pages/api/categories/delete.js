import ConnectDB from "@/utils/connect_db"
import Category from "@/models/category"
import Product from "@/models/product"
import { cascadePaths } from "@/utils/category-tree"
const mongoose = require('mongoose')
import StandardApi from "@/middlewares/standard_api";

// Only accessable by Admin 
const DeleteCategories = async (req, res) => StandardApi(req, res, { method: "PUT", verify_admin: true }, async () => {
    const { categories } = req.body
    if (!categories || categories.length < 1) return res.status(400).json({ success: false, msg: "Categories array is required with atleast one valid id." })

    await ConnectDB()
    const defaultCategory = await Category.findOne({ slug: "default/" })
    let deletedCount = 0
    DeleteCategoriesLoop: for (const category_id of categories) {
        if (!mongoose.Types.ObjectId.isValid(category_id)) continue DeleteCategoriesLoop
        let category = await Category.findById(category_id)
        if (!category) continue DeleteCategoriesLoop

        // if this category has a parent
        if (category.parent) {
            await Category.findByIdAndUpdate(category.parent,
                { $pull: { children: category._id } },
                { new: true }
            )
        }

        // if this category has children, they take its place at the root level
        for (const child of category.children) {
            const foundChild = await Category.findById(child)
            if (!foundChild) continue
            const promotedChild = await Category.findByIdAndUpdate(child, {
                $unset: { parent: "" },
                path: foundChild.slug
            }, { new: true })
            await cascadePaths(promotedChild)
        }

        // products are never left pointing at a category that no longer exists
        await Product.updateMany({ categories: category._id }, { $pull: { categories: category._id } })
        if (defaultCategory) await Product.updateMany({ categories: { $size: 0 } }, { $addToSet: { categories: defaultCategory._id } })

        await Category.findByIdAndDelete(category._id);
        deletedCount++
    };

    let restCategories = await Category.find().sort({ path: 1 }).populate('parent')
    res.status(200).json({
        success: true,
        msg: `${deletedCount} category(s) deleted successfully.`,
        deletedCount,
        length: restCategories.length,
        categories: restCategories

    })
})
export default DeleteCategories

import mongoose from "mongoose"
import Category from "@/models/category"

// A category is addressable either by its ObjectId or by its slug/path, so public
// URLs and the featured menus can point at a category without hardcoding its id.
export const categoryFilter = (identifier) => {
    const key = String(identifier || "")
    if (mongoose.Types.ObjectId.isValid(key)) return { _id: key }
    const withSlash = key.endsWith("/") ? key : `${key}/`
    return { $or: [{ slug: withSlash }, { path: withSlash }] }
}

// A category path is the concatenation of its ancestors' slugs, so every descendant
// has to be re-written whenever a category is re-slugged, re-parented or deleted.
export const cascadePaths = async (category) => {
    const children = await Category.find({ parent: category._id })
    for (const child of children) {
        const updatedChild = await Category.findByIdAndUpdate(
            child._id,
            { path: `${category.path}${child.slug}` },
            { new: true }
        )
        await cascadePaths(updatedChild)
    }
}

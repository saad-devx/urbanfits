// Stored image records are paths relative to the bucket, but some of them hold a full
// url instead: google profile pictures, and anything saved before the storage migration.
// Prefixing those again produces a broken host, so they're passed through untouched.
const imageUrl = (src) => {
    if (typeof src !== "string" || !src) return null
    if (src.startsWith("http://") || src.startsWith("https://")) return src
    return process.env.NEXT_PUBLIC_BASE_IMG_URL + src
}
export default imageUrl

import axios from "axios"

const uploadImage = async (file, fileKey, contentType) => {
    try {
        // the presigned url is signed against a content type, the PUT has to repeat the same one
        const fileType = contentType || file?.type || "image/webp"
        const { data } = await axios.get(`${process.env.NEXT_PUBLIC_HOST}/api/S3/signed-url?file_key=${fileKey}&content_type=${fileType}`)
        await axios.put(data.uploadUrl, file, { headers: { "Content-Type": fileType } })
        return '/' + fileKey
    } catch (error) { console.log(error.response); }
}
export default uploadImage

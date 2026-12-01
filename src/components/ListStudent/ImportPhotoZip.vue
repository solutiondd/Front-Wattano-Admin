
<template>
    <dialog ref="modalRef" class="modal">
        <div class="modal-box max-w-5xl">
            <h3 class="font-bold text-xl mb-2">อัปเดตรูปนักเรียนจาก ZIP</h3>
            <p class="text-sm text-base-content/60 mb-4">
                รูปภาพต้องตั้งชื่อไฟล์ให้ตรงกับรหัสนักเรียน เช่น 65001.jpg
            </p>

            <!-- เลือก ZIP -->
            <div v-if="!rows.length" class="border-2 border-dashed rounded-xl p-8 text-center">
                <div class="text-4xl mb-3">📦</div>
                <p class="font-semibold mb-2">เลือกไฟล์ ZIP ที่มีรูปนักเรียน</p>
                <p class="text-xs text-base-content/60 mb-4">
                    รองรับ JPG, JPEG, PNG และ WEBP
                </p>

                <input
                    ref="zipInputRef"
                    type="file"
                    accept=".zip,application/zip"
                    class="file-input file-input-bordered w-full max-w-sm"
                    @change="handleZipChange"
                />

                <div v-if="processing" class="mt-4">
                    <span class="loading loading-spinner loading-md"></span>
                    <p class="text-sm mt-2">{{ processMessage }}</p>
                </div>

                <div v-if="errorMessage" class="text-error text-sm mt-3">
                    {{ errorMessage }}
                </div>
            </div>

            <!-- ผลการจับคู่ -->
            <div v-else class="space-y-4">

                <div class="flex flex-wrap gap-2">
                    <div class="badge badge-success badge-lg">
                        พร้อมอัปเดต {{ readyCount }}
                    </div>
                    <div class="badge badge-warning badge-lg">
                        ไม่พบรูป {{ missingCount }}
                    </div>
                    <div class="badge badge-error badge-lg">
                        มีปัญหา {{ problemCount }}
                    </div>
                </div>

                <div class="text-sm text-base-content/60">
                    นักเรียนทั้งหมด {{ students.length }} คน
                    | พบรูป {{ matchedCount }} คน
                </div>

                <div class="overflow-x-auto border rounded-lg max-h-[450px]">
                    <table class="table table-sm table-pin-rows">
                        <thead>
                            <tr>
                                <th>รูป</th>
                                <th>รหัสนักเรียน</th>
                                <th>ชื่อ-นามสกุล</th>
                                <th>ไฟล์รูป</th>
                                <th>สถานะ</th>
                            </tr>
                        </thead>

                        <tbody>
                            <tr v-for="row in rows" :key="row.key">
                                <td>
                                    <img
                                        v-if="row.preview"
                                        :src="row.preview"
                                        class="w-12 h-12 object-cover rounded-lg"
                                    />
                                    <div v-else class="w-12 h-12 bg-base-200 rounded-lg flex items-center justify-center">
                                        <span class="text-xs">ไม่มีรูป</span>
                                    </div>
                                </td>

                                <td class="font-semibold">
                                    {{ row.userid }}
                                </td>

                                <td>{{ row.name }}</td>

                                <td class="text-xs">{{ row.filename || '-' }}</td>

                                <td>
                                    <span
                                        v-if="row.status === 'ready'"
                                        class="badge badge-success"
                                    >พร้อมอัปเดต</span>

                                    <span
                                        v-else-if="row.status === 'missing'"
                                        class="badge badge-warning"
                                    >ไม่มีรูปใน ZIP</span>

                                    <span
                                        v-else-if="row.status === 'uploading'"
                                        class="badge badge-info"
                                    >กำลังอัปโหลด</span>

                                    <span
                                        v-else-if="row.status === 'success'"
                                        class="badge badge-success"
                                    >สำเร็จ</span>

                                    <span
                                        v-else
                                        class="badge badge-error"
                                        :title="row.error"
                                    >{{ row.statusLabel || 'ไม่สามารถใช้รูปได้' }}</span>

                                    <p v-if="row.error" class="text-xs text-error mt-1">
                                        {{ row.error }}
                                    </p>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div v-if="unmatchedFiles.length" class="collapse collapse-arrow bg-base-200 rounded-lg">
                    <input type="checkbox" />
                    <div class="collapse-title text-sm font-semibold">
                        ไฟล์ที่ไม่พบรหัสนักเรียน ({{ unmatchedFiles.length }} ไฟล์)
                    </div>
                    <div class="collapse-content">
                        <div v-for="file in unmatchedFiles" :key="file" class="text-xs py-1">
                            {{ file }}
                        </div>
                    </div>
                </div>

                <div v-if="uploading" class="space-y-2">
                    <div class="flex justify-between text-sm">
                        <span>กำลังอัปเดตรูปภาพ</span>
                        <span>{{ uploadProgress }}%</span>
                    </div>
                    <progress
                        class="progress progress-primary w-full"
                        :value="uploadProgress"
                        max="100"
                    ></progress>
                    <p class="text-xs text-base-content/60">
                        {{ completedCount }} / {{ readyCount }} รายการ
                    </p>
                </div>

                <div v-if="finished" class="alert alert-success text-sm">
                    อัปเดตสำเร็จ {{ successCount }} รูป
                    | ล้มเหลว {{ failedCount }} รูป
                </div>
            </div>

            <div class="modal-action">
              <button
    class="btn btn-ghost"
    :disabled="processing || uploading"
    @click="rows.length ? resetModal() : closeModal()"
>
    {{ rows.length ? 'เลือก ZIP ใหม่' : 'ยกเลิก' }}
</button>

                <button
                    v-if="rows.length && !finished"
                    class="btn btn-primary"
                    :disabled="uploading || processing || readyCount === 0"
                    @click="confirmUpload"
                >
                    <span v-if="uploading" class="loading loading-spinner loading-sm"></span>
                    ยืนยันอัปเดต {{ readyCount }} รูป
                </button>

                <button
                    v-if="finished"
                    class="btn btn-success"
                    @click="closeModal"
                >
                    เสร็จสิ้น
                </button>
            </div>
        </div>
    </dialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import JSZip from 'jszip'
import { StudentService } from '../../api/student'

const emit = defineEmits(['success'])

const modalRef = ref(null)
const zipInputRef = ref(null)

const students = ref([])
const rows = ref([])
const unmatchedFiles = ref([])

const processing = ref(false)
const uploading = ref(false)
const finished = ref(false)
const processMessage = ref('')
const errorMessage = ref('')

const uploadProgress = ref(0)
const completedCount = ref(0)
const successCount = ref(0)
const failedCount = ref(0)

const studentService = new StudentService()

const readyCount = computed(() =>
    rows.value.filter(row => row.status === 'ready').length
)

const missingCount = computed(() =>
    rows.value.filter(row => row.status === 'missing').length
)

const problemCount = computed(() =>
    rows.value.filter(row =>
        ['error', 'duplicate', 'ambiguous', 'failed'].includes(row.status)
    ).length
)

const matchedCount = computed(() =>
    rows.value.filter(row =>
        !['missing', 'duplicate', 'ambiguous'].includes(row.status)
    ).length
)

const successRows = computed(() =>
    rows.value.filter(row => row.status === 'success')
)

const successCountDisplay = computed(() => successRows.value.length)

const normalizeUserid = (userid) => String(userid ?? '').trim()

const getStudentName = (student) => {
    return student.name ||
        [
            student.pre_name,
            student.first_name,
            student.last_name
        ].filter(Boolean).join(' ') ||
        '-'
}

const toDataURL = (blob) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = e => resolve(e.target.result)
        reader.onerror = () => reject(new Error('อ่านรูปภาพไม่สำเร็จ'))
        reader.readAsDataURL(blob)
    })
}

// บีบอัดรูปให้ไม่เกิน 70KB และความกว้างไม่เกิน 450px
async function resizeImage(file, maxSizeKB = 70, targetWidth = 450) {
    return new Promise((resolve, reject) => {
        const img = new Image()
        const reader = new FileReader()

        reader.onload = (e) => {
            img.onload = () => {
                const canvas = document.createElement('canvas')
                const ctx = canvas.getContext('2d')
                const maxBytes = maxSizeKB * 1024

                let width = Math.min(targetWidth, img.width)
                let height = Math.max(
                    1,
                    Math.round((img.height * width) / img.width)
                )
                let quality = 0.9

                function tryCompress() {
                    canvas.width = Math.max(1, Math.round(width))
                    canvas.height = Math.max(1, Math.round(height))

                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

                    canvas.toBlob((blob) => {
                        if (!blob) {
                            reject(new Error('บีบอัดรูปไม่สำเร็จ'))
                            return
                        }

                        if (blob.size <= maxBytes) {
                            resolve(blob)
                            return
                        }

                        if (quality > 0.45) {
                            quality -= 0.07
                            tryCompress()
                            return
                        }

                        if (width > 120) {
                            width = Math.max(120, Math.round(width * 0.9))
                            height = Math.max(
                                1,
                                Math.round((img.height * width) / img.width)
                            )
                            quality = 0.9
                            tryCompress()
                            return
                        }

                        reject(new Error('ไม่สามารถบีบอัดรูปให้ไม่เกิน 70KB ได้'))
                    }, 'image/jpeg', quality)
                }

                tryCompress()
            }

            img.onerror = () => reject(new Error('ไฟล์รูปไม่ถูกต้อง'))
            img.src = e.target.result
        }

        reader.onerror = () => reject(new Error('อ่านไฟล์รูปไม่สำเร็จ'))
        reader.readAsDataURL(file)
    })
}

// โหลด Face Detector
let faceapiLib = null
let faceModelReady = false

const detectFace = async (file) => {
    if (!faceapiLib) {
        faceapiLib = await import('face-api.js')
    }

    if (!faceModelReady) {
        await faceapiLib.nets.tinyFaceDetector.loadFromUri('/models')
        faceModelReady = true
    }

    const img = await faceapiLib.bufferToImage(file)

    const detections = await faceapiLib.detectAllFaces(
        img,
        new faceapiLib.TinyFaceDetectorOptions({
            inputSize: 416,
            scoreThreshold: 0.5
        })
    )

    return detections.length > 0
}

const getFileName = (path) => {
    return path.split('/').pop()
}

const getUseridFromFilename = (filename) => {
    return filename.replace(/\.(jpg|jpeg|png|webp)$/i, '').trim()
}

const handleZipChange = async (event) => {
    const zipFile = event.target.files?.[0]

    errorMessage.value = ''
    rows.value = []
    unmatchedFiles.value = []

    if (!zipFile) return

    if (!zipFile.name.toLowerCase().endsWith('.zip')) {
        errorMessage.value = 'กรุณาเลือกไฟล์ ZIP เท่านั้น'
        return
    }

    processing.value = true

    try {
        processMessage.value = 'กำลังแตกไฟล์ ZIP...'

        const zip = await JSZip.loadAsync(zipFile)

        const imageEntries = Object.values(zip.files).filter(entry => {
            if (entry.dir) return false

            const path = entry.name

            if (path.includes('__MACOSX/') || path.split('/').some(part => part.startsWith('.'))) {
                return false
            }

            return /\.(jpg|jpeg|png|webp)$/i.test(path)
        })

        if (!imageEntries.length) {
            throw new Error('ไม่พบไฟล์รูปภาพใน ZIP')
        }

        const fileGroups = new Map()

        for (const entry of imageEntries) {
            const filename = getFileName(entry.name)
            const userid = getUseridFromFilename(filename)

            if (!fileGroups.has(userid)) {
                fileGroups.set(userid, [])
            }

            fileGroups.get(userid).push(entry)
        }

        // จัดกลุ่มนักเรียนตาม userid
        const studentGroups = new Map()

        for (const student of students.value) {
            const userid = normalizeUserid(student.userid)

            if (!studentGroups.has(userid)) {
                studentGroups.set(userid, [])
            }

            studentGroups.get(userid).push(student)
        }

        const resultRows = []
        unmatchedFiles.value = []

        // ตรวจสอบรูปของนักเรียนทุกคน
        let index = 0

        for (const [userid, matchedStudents] of studentGroups) {
            index++

            processMessage.value =
                `กำลังตรวจสอบรูป ${index} / ${studentGroups.size}`

            const student = matchedStudents[0]
            const files = fileGroups.get(userid) || []

            const row = {
                key: `${userid}-${index}`,
                student,
                userid,
                name: getStudentName(student),
                filename: '',
                file: null,
                preview: '',
                status: 'missing',
                statusLabel: '',
                error: ''
            }

            if (matchedStudents.length > 1) {
                row.status = 'ambiguous'
                row.statusLabel = 'รหัสนักเรียนซ้ำ'
                row.error = 'พบรหัสนักเรียนซ้ำในฐานข้อมูล'
            } else if (files.length > 1) {
                row.status = 'duplicate'
                row.statusLabel = 'พบไฟล์ซ้ำ'
                row.error = 'พบรูปหลายไฟล์ที่ใช้รหัสนักเรียนเดียวกัน'
            } else if (files.length === 1) {
                const entry = files[0]
                row.filename = getFileName(entry.name)

                try {
                    const blob = await entry.async('blob')

                    const originalFile = new File(
                        [blob],
                        row.filename,
                        { type: blob.type || 'image/jpeg' }
                    )

                    const resizedBlob = await resizeImage(originalFile, 70, 450)

                    const resizedFile = new File(
                        [resizedBlob],
                        `${userid}.jpg`,
                        { type: 'image/jpeg' }
                    )

                    const hasFace = await detectFace(resizedFile)

                    if (!hasFace) {
                        throw new Error('ไม่พบใบหน้าในรูป')
                    }

                    row.file = resizedFile
                    row.preview = await toDataURL(resizedBlob)
                    row.status = 'ready'

                } catch (error) {
                    row.status = 'error'
                    row.statusLabel = 'รูปไม่ผ่าน'
                    row.error = error?.message || 'ตรวจสอบรูปไม่สำเร็จ'
                }

                fileGroups.delete(userid)
            }

            resultRows.push(row)
        }

        // ไฟล์ที่ไม่พบรหัสนักเรียน
        for (const [userid, files] of fileGroups) {
            for (const file of files) {
                unmatchedFiles.value.push(getFileName(file.name))
            }
        }

        rows.value = resultRows

        if (!rows.value.some(row => row.status === 'ready')) {
            errorMessage.value = 'ไม่พบรูปที่พร้อมอัปเดต กรุณาตรวจสอบไฟล์ ZIP'
        }

    } catch (error) {
        console.error('ZIP import error:', error)
        errorMessage.value = error?.message || 'ไม่สามารถอ่านไฟล์ ZIP ได้'
    } finally {
        processing.value = false
        processMessage.value = ''
    }
}

const parseStudentName = (name) => {
    if (!name) return { pre: '', first: '', last: '' }

    const parts = name.trim().split(/\s+/)

    return {
        pre: parts[0] || '',
        first: parts[1] || '',
        last: parts.slice(2).join(' ') || ''
    }
}

const confirmUpload = async () => {
    if (uploading.value || processing.value) return

    const targets = rows.value.filter(row => row.status === 'ready')

    if (!targets.length) return

    const { default: Swal } = await import('sweetalert2')

    // ปิด Modal เดิม โดยไม่ล้างข้อมูลรูปภาพ
    modalRef.value?.close()

    const result = await Swal.fire({
        icon: 'warning',
        title: 'ยืนยันการอัปเดตรูป?',
        html: `
            <p>กำลังจะเปลี่ยนรูปนักเรียนจำนวน <b>${targets.length}</b> คน</p>
            <p class="text-sm mt-2">
                รูปใหม่จะแทนที่รูปเดิมในข้อมูลนักเรียน
            </p>
        `,
        showCancelButton: true,
        confirmButtonText: 'ยืนยันอัปเดต',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#2563eb',
        returnFocus: false
    })

    // เปิด Modal เดิมกลับมา หากกดยกเลิก
    if (!result.isConfirmed) {
        modalRef.value?.showModal()
        return
    }

    uploading.value = true
    uploadProgress.value = 0
    completedCount.value = 0
    successCount.value = 0
    failedCount.value = 0

    // เปิด Modal เพื่อแสดงสถานะการอัปโหลด
    modalRef.value?.showModal()

    try {
        for (let i = 0; i < targets.length; i++) {
            const row = targets[i]

            row.status = 'uploading'

            try {
                const studentId = row.student?._id || row.student?.id

                if (!studentId) {
                    throw new Error(
                        `ไม่พบ ID ของนักเรียน รหัส ${row.userid}`
                    )
                }

                const rawResponse =
                    await studentService.getStudentByUseridRaw(row.userid)

                const originalStudent =
                    rawResponse?.data?.data ??
                    rawResponse?.data ??
                    rawResponse

                if (!originalStudent?.userid) {
                    throw new Error(
                        `ไม่พบข้อมูลนักเรียนรหัส ${row.userid}`
                    )
                }

                const parsed = parseStudentName(originalStudent.name)

                if (!parsed.pre || !parsed.first || !parsed.last) {
                    throw new Error(
                        `ข้อมูลชื่อของนักเรียน ${row.userid} ไม่ครบถ้วน`
                    )
                }

                const targetId =
                    originalStudent._id || originalStudent.id

                if (!targetId) {
                    throw new Error(
                        `ไม่พบ ID ของนักเรียนรหัส ${row.userid}`
                    )
                }

                const updateData = {
                    userid: originalStudent.userid,
                    pre_name: parsed.pre,
                    first_name: parsed.first,
                    last_name: parsed.last,
                    grade: originalStudent.grade || '',
                    classroom: originalStudent.classroom || '',
                    rfid: originalStudent.rfid || '',
                    guardian_phone:
                        originalStudent.guardian_phone || '',
                    no_use_face:
                        originalStudent.no_use_face ?? false,
                    picture: row.file
                }

                const response = await studentService.updateStudent(
                    targetId,
                    updateData
                )

                if (response.message !== 'Success') {
                    throw new Error(
                        response.message || 'อัปเดตไม่สำเร็จ'
                    )
                }

                row.status = 'success'
                successCount.value++

            } catch (error) {
                row.status = 'failed'
                row.statusLabel = 'อัปโหลดไม่สำเร็จ'

                row.error =
                    error?.response?.data?.error ||
                    error?.message ||
                    'ไม่สามารถอัปเดตรูปได้'

                failedCount.value++
            }

            completedCount.value++

            uploadProgress.value = Math.round(
                (completedCount.value / targets.length) * 100
            )
        }

        finished.value = true

        if (successCount.value > 0) {
            emit('success')
        }

        // ปิด Modal ก่อนแสดงผลสรุป
        modalRef.value?.close()

        await Swal.fire({
            icon: failedCount.value === 0 ? 'success' : 'warning',
            title: 'ดำเนินการเสร็จสิ้น',
            html: `
                <p>สำเร็จ <b>${successCount.value}</b> รูป</p>
                <p>ล้มเหลว <b>${failedCount.value}</b> รูป</p>
            `,
            confirmButtonColor: '#2563eb',
            confirmButtonText: 'ตกลง',
            returnFocus: false
        })

        // เปิดกลับมาเพื่อให้ตรวจสอบผลการอัปโหลด
        modalRef.value?.showModal()

    } finally {
        uploading.value = false
    }
}

const openModal = (studentList = []) => {
    students.value = studentList
    rows.value = []
    unmatchedFiles.value = []
    errorMessage.value = ''
    finished.value = false
    uploadProgress.value = 0
    completedCount.value = 0
    successCount.value = 0
    failedCount.value = 0

    modalRef.value?.showModal()
}

const resetModal = () => {
    if (processing.value || uploading.value) return

    rows.value = []
    unmatchedFiles.value = []
    errorMessage.value = ''
    finished.value = false

    if (zipInputRef.value) {
        zipInputRef.value.value = ''
    }
}

const closeModal = () => {
    if (uploading.value || processing.value) return

    modalRef.value?.close()
    resetModal()
}

defineExpose({ openModal, closeModal })
</script>

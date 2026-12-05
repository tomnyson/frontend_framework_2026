<script setup>
import { computed, reactive, watch } from 'vue'

const EMPTY_FORM = { ten: '', mo_ta: '', hinh_anh: '', gia: 0, ton_kho: 0 }

const props = defineProps({
  // null = thêm mới, object = sản phẩm đang sửa
  initial: { type: Object, default: null },
  isSaving: { type: Boolean, default: false }
})
const emit = defineEmits(['submit', 'cancel'])

const form = reactive({ ...EMPTY_FORM })
const errors = reactive({})
const isEditing = computed(() => props.initial !== null)

const resetForm = (source) => {
  Object.assign(form, EMPTY_FORM, source ? pickFields(source) : {})
  Object.keys(errors).forEach((key) => delete errors[key])
}
const pickFields = (p) => ({
  ten: p.ten ?? '',
  mo_ta: p.mo_ta ?? '',
  hinh_anh: p.hinh_anh ?? '',
  gia: Number(p.gia) || 0,
  ton_kho: Number(p.ton_kho) || 0
})

watch(() => props.initial, resetForm, { immediate: true })

const validate = () => {
  const next = {}
  if (!form.ten.trim()) next.ten = 'Nhập tên sản phẩm.'
  if (!Number.isFinite(Number(form.gia)) || Number(form.gia) < 0) next.gia = 'Giá phải là số từ 0 trở lên.'
  if (!Number.isInteger(Number(form.ton_kho)) || Number(form.ton_kho) < 0) next.ton_kho = 'Tồn kho phải là số nguyên từ 0.'
  if (form.hinh_anh && !/^https?:\/\//.test(form.hinh_anh.trim())) next.hinh_anh = 'Link ảnh phải bắt đầu bằng http:// hoặc https://'
  Object.keys(errors).forEach((key) => delete errors[key])
  Object.assign(errors, next)
  return Object.keys(next).length === 0
}

const onSubmit = () => {
  if (!validate()) return
  emit('submit', {
    ten: form.ten.trim(),
    mo_ta: form.mo_ta.trim(),
    hinh_anh: form.hinh_anh.trim(),
    gia: Number(form.gia),
    ton_kho: Number(form.ton_kho)
  })
}
</script>

<template>
  <form class="p-form" novalidate @submit.prevent="onSubmit">
    <div class="p-form__head">
      <h3 class="p-form__title">{{ isEditing ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới' }}</h3>
      <span v-if="isEditing" class="p-form__id">Mã: {{ initial.id }}</span>
    </div>

    <div class="p-form__grid">
      <label class="field field--wide">
        <span>Tên sản phẩm</span>
        <input v-model="form.ten" type="text" class="form-control" :class="{ 'is-invalid': errors.ten }" />
        <small v-if="errors.ten" class="field__error">{{ errors.ten }}</small>
      </label>

      <label class="field field--wide">
        <span>Mô tả</span>
        <textarea v-model="form.mo_ta" rows="3" class="form-control"></textarea>
      </label>

      <label class="field field--wide">
        <span>Link hình ảnh</span>
        <input v-model="form.hinh_anh" type="url" class="form-control" placeholder="https://…" :class="{ 'is-invalid': errors.hinh_anh }" />
        <small v-if="errors.hinh_anh" class="field__error">{{ errors.hinh_anh }}</small>
      </label>

      <label class="field">
        <span>Giá (₫)</span>
        <input v-model="form.gia" type="number" min="0" step="1000" class="form-control num" :class="{ 'is-invalid': errors.gia }" />
        <small v-if="errors.gia" class="field__error">{{ errors.gia }}</small>
      </label>

      <label class="field">
        <span>Tồn kho</span>
        <input v-model="form.ton_kho" type="number" min="0" step="1" class="form-control num" :class="{ 'is-invalid': errors.ton_kho }" />
        <small v-if="errors.ton_kho" class="field__error">{{ errors.ton_kho }}</small>
      </label>
    </div>

    <div class="p-form__actions">
      <button type="submit" class="tn-btn tn-btn--ink" :disabled="isSaving">
        {{ isSaving ? 'Đang lưu…' : isEditing ? 'Lưu thay đổi' : 'Thêm sản phẩm' }}
      </button>
      <button type="button" class="tn-link" @click="emit('cancel')">Hủy</button>
    </div>
  </form>
</template>

<style scoped>
.p-form {
  padding: 28px;
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: var(--shadow-md);
}
.p-form__head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 20px; }
.p-form__title { margin: 0; font-size: 1.15rem; font-weight: 700; letter-spacing: -0.02em; }
.p-form__id { color: var(--ink-3); font-size: 0.85rem; }

.p-form__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.field { display: grid; gap: 6px; }
.field--wide { grid-column: 1 / -1; }
.field > span { color: var(--ink-2); font-size: 0.85rem; font-weight: 500; }
.field .form-control {
  border-color: var(--line);
  border-radius: var(--r-sm);
  background: var(--paper);
}
.field .form-control:focus { border-color: var(--ink-3); box-shadow: 0 0 0 3px var(--accent-soft); background: var(--surface); }
.field__error { color: var(--danger); font-size: 0.8rem; }

.p-form__actions { display: flex; align-items: center; gap: 20px; margin-top: 24px; }

@media (max-width: 575.98px) {
  .p-form { padding: 20px; }
  .p-form__grid { grid-template-columns: 1fr; }
}
</style>

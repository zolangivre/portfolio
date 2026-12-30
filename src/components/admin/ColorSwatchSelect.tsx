'use client'

import { FieldDescription, FieldLabel, useField, useTranslation } from '@payloadcms/ui'
import type { SelectFieldClientComponent } from 'payload'

import { palette } from '@/lib/theme/palette'

export const ColorSwatchSelect: SelectFieldClientComponent = ({ field, path, readOnly }) => {
  const { disabled, setValue, value } = useField<string>({ path })
  const { t } = useTranslation()
  const allowsEmpty = !field.required
  // A document in the trash, or one this user can't edit.
  const locked = Boolean(readOnly || disabled)

  // A custom field draws all of itself: without these two, the swatches are an
  // unnamed row of dots.
  return (
    <div className="field-type">
      <FieldLabel as="span" label={field.label} path={path} required={field.required} />
      <div className="color-swatch-select">
        {allowsEmpty ? (
          <button
            aria-label={t('general:none')}
            aria-pressed={!value}
            className="color-swatch-select__item color-swatch-select__item--empty"
            data-active={!value}
            disabled={locked}
            key="__none"
            onClick={() => setValue(null)}
            title={t('general:none')}
            type="button"
          />
        ) : null}
        {palette.map((color) => {
          const active = value === color.key

          return (
            <button
              aria-label={color.label}
              aria-pressed={active}
              className="color-swatch-select__item"
              data-active={active}
              disabled={locked}
              key={color.key}
              onClick={() => setValue(color.key)}
              style={{
                background: `linear-gradient(135deg, ${color.light} 50%, ${color.dark} 50%)`,
              }}
              title={color.label}
              type="button"
            />
          )
        })}
      </div>
      <FieldDescription description={field.admin?.description} path={path} />
    </div>
  )
}

import { coloursOf, sizesOf } from '../lib/catalogue.js'

function Options({ name, label, values, selected, isAvailable, onChange }) {
  return (
    <fieldset className="options">
      <legend>{label}</legend>
      {values.map((value) => (
        <label key={value} className={isAvailable(value) ? undefined : 'is-out'}>
          <input type="radio" name={name} value={value} checked={selected === value} onChange={() => onChange(value)} />
          <span>
            {value}
            {!isAvailable(value) && <span className="visually-hidden"> (sold out)</span>}
          </span>
        </label>
      ))}
    </fieldset>
  )
}

export default function VariantPicker({ variants, size, colour, onSize, onColour }) {
  const colours = coloursOf(variants)
  const ofColour = colours.length ? variants.filter((v) => v.colour === colour) : variants
  const sizes = sizesOf(ofColour)
  return (
    <>
      {colours.length > 0 && (
        <Options
          name="colour"
          label="Colour"
          values={colours}
          selected={colour}
          onChange={onColour}
          isAvailable={(c) => variants.some((v) => v.colour === c && v.stock > 0)}
        />
      )}
      {sizes.length > 0 && (
        <Options
          name="size"
          label="Size"
          values={sizes}
          selected={size}
          onChange={onSize}
          isAvailable={(s) => ofColour.some((v) => v.size === s && v.stock > 0)}
        />
      )}
    </>
  )
}

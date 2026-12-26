import MenuItem from '@mui/material/MenuItem'
import TextField, { type TextFieldProps } from '@mui/material/TextField'

type Choice = { value: string | number; name: string }
type Props = Omit<TextFieldProps, 'onChange' | 'select'> & {
  choices: Choice[]
  anyLabel?: string
  onChange: (value: string) => void
}

export function SelectField({ choices, anyLabel, onChange, ...props }: Props) {
  return (
    <TextField select onChange={(event) => onChange(event.target.value)} {...props}>
      {anyLabel && <MenuItem value="">{anyLabel}</MenuItem>}
      {choices.map(({ value, name }) => <MenuItem key={value} value={String(value)}>{name}</MenuItem>)}
    </TextField>
  )
}

// oxlint-disable-next-line react/only-export-components
export const optionChoices = (options: { id: number; name: string }[] = []): Choice[] =>
  options.map(({ id, name }) => ({ value: id, name }))

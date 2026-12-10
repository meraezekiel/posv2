import { useCountUp } from '../lib/useCountUp'

/** A number that counts up to its value when it appears or changes. */
export default function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  return <>{format(useCountUp(value))}</>
}

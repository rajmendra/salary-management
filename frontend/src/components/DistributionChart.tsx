import Box from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { Bucket } from '../api/types'
import { compactMoney, count } from '../format'

const HEIGHT = 180

// A histogram: how many people are paid within each range.
export function DistributionChart({ buckets, currency }: { buckets: Bucket[]; currency: string }) {
  const highest = Math.max(...buckets.map((bucket) => bucket.headcount), 1)
  const range = ({ from, to }: Bucket) => `${compactMoney(from, currency)} to ${compactMoney(to, currency)}`

  return (
    <Box role="figure" aria-label="Number of employees in each salary range">
      <Box component="ul" sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: HEIGHT + 20, m: 0, p: 0, listStyle: 'none', borderBottom: 1, borderColor: 'text.secondary' }}>
        {buckets.map((bucket) => (
          <Tooltip key={bucket.from} title={`${range(bucket)}: ${count(bucket.headcount)} employees`}>
            <Box
              component="li" tabIndex={0}
              sx={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', '&:hover > div': { opacity: 0.75 } }}
            >
              {bucket.headcount === highest && <Typography variant="caption" color="text.secondary">{count(bucket.headcount)}</Typography>}
              {/* The px unit matters: MUI reads a bare number of 1 or less as a percentage. */}
              <Box data-testid="bar" sx={{ width: '100%', maxWidth: 48, height: `${(bucket.headcount / highest) * HEIGHT}px`, minHeight: bucket.headcount ? 2 : 0, bgcolor: 'primary.main', borderRadius: '4px 4px 0 0' }} />
            </Box>
          </Tooltip>
        ))}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
        <Typography variant="caption" color="text.secondary">{compactMoney(buckets[0].from, currency)}</Typography>
        <Typography variant="caption" color="text.secondary">{compactMoney(buckets[buckets.length - 1].to, currency)}</Typography>
      </Box>
    </Box>
  )
}

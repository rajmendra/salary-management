import { render, screen } from '@testing-library/react'
import { DistributionChart } from './DistributionChart'

test('a bar for very few people stays very short', () => {
  render(<DistributionChart currency="USD" buckets={[{ from: '0', to: '10', headcount: 900 }, { from: '10', to: '20', headcount: 1 }]} />)
  const [tall, short] = screen.getAllByTestId('bar')
  expect(tall).toHaveStyle({ height: '180px' })
  expect(short).toHaveStyle({ height: '0.2px', minHeight: '2px' })
})

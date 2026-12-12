import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface ChartSeriesPoint {
  name: string;
  SCZone: number;
  JAFZA: number;
}

interface ChartProps {
  data: ChartSeriesPoint[];
  /** Top of the y axis: 25 for the four-criteria score, 100 for the simulator. */
  maxScore: number;
  /** Width of each bar in px. */
  barSize?: number;
  /** Show the value out of maxScore in the tooltip. */
  showOutOf?: boolean;
  height?: number | `${number}%`;
}

const ScoreBars: React.FC<ChartProps> = ({
  data,
  maxScore,
  barSize = 36,
  showOutOf = false,
  height = '100%',
}) => (
  <ResponsiveContainer width="100%" height={height}>
    <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 5 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} />
      <YAxis domain={[0, maxScore]} tick={{ fontSize: 11, fill: '#475569' }} />
      <Tooltip
        formatter={
          showOutOf
            ? (v) => [`${Number(v ?? 0)}/${maxScore}`, undefined]
            : undefined
        }
      />
      <Legend wrapperStyle={{ fontSize: '12px' }} />
      <Bar dataKey="SCZone" fill="#0B192C" radius={[4, 4, 0, 0]} maxBarSize={barSize} />
      <Bar dataKey="JAFZA" fill="#15803D" radius={[4, 4, 0, 0]} maxBarSize={barSize} />
    </BarChart>
  </ResponsiveContainer>
);

/**
 * The four-criteria score chart on the advisor result view.
 * Lives in its own module so the chart library is not in the advisor route's
 * first-paint path: the route renders its heading and controls, then this
 * module is fetched and mounted into a placeholder of the same height.
 */
export const ScoreChart: React.FC<ChartProps> = (props) => <ScoreBars {...props} />;

/** The baseline vs what-if comparison chart on the simulator view. */
export const SimulatorChart: React.FC<ChartProps> = (props) => <ScoreBars {...props} />;

export default ScoreChart;

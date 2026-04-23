import { motion } from 'framer-motion';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

/**
 * MiniChart Component
 * Lightweight chart for behavioral analytics
 * Types: line, area, bar
 * Fully accessible with ARIA labels and descriptions
 */
const MiniChart = ({ 
    type = 'line',
    data = [],
    dataKey = 'value',
    xAxisKey = 'name',
    title,
    subtitle,
    color = '#3b82f6',
    height = 250,
    ariaLabel,
    ariaDescription
}) => {
    if (!data || data.length === 0) {
        return (
            <div className="w-full h-64 flex items-center justify-center bg-white/5 rounded-lg" role="status" aria-live="polite">
                <p className="text-gray-400 text-sm">No data available</p>
            </div>
        );
    }

    // Generate accessible description of chart data
    const generateDataDescription = () => {
        if (!data || data.length === 0) return '';
        const min = Math.min(...data.map(d => d[dataKey] || 0));
        const max = Math.max(...data.map(d => d[dataKey] || 0));
        return `Chart showing ${title || 'data'} ranging from ${min} to ${max}`;
    };

    const renderChart = () => {
        switch (type) {
            case 'area':
                return (
                    <ResponsiveContainer width="100%" height={height}>
                        <AreaChart data={data} role="img" aria-label={ariaLabel || `${title} area chart`}>
                            <defs>
                                <linearGradient id={`gradient-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={color} stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor={color} stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey={xAxisKey} stroke="rgba(255,255,255,0.5)" style={{ fontSize: '12px' }} />
                            <YAxis stroke="rgba(255,255,255,0.5)" style={{ fontSize: '12px' }} />
                            <Tooltip 
                                contentStyle={{ 
                                    backgroundColor: 'rgba(0,0,0,0.8)', 
                                    border: `1px solid ${color}`,
                                    borderRadius: '8px',
                                    color: '#fff'
                                }}
                            />
                            <Area 
                                type="monotone" 
                                dataKey={dataKey} 
                                stroke={color} 
                                fill={`url(#gradient-${dataKey})`}
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                );
            case 'bar':
                return (
                    <ResponsiveContainer width="100%" height={height}>
                        <BarChart data={data} role="img" aria-label={ariaLabel || `${title} bar chart`}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey={xAxisKey} stroke="rgba(255,255,255,0.5)" style={{ fontSize: '12px' }} />
                            <YAxis stroke="rgba(255,255,255,0.5)" style={{ fontSize: '12px' }} />
                            <Tooltip 
                                contentStyle={{ 
                                    backgroundColor: 'rgba(0,0,0,0.8)', 
                                    border: `1px solid ${color}`,
                                    borderRadius: '8px',
                                    color: '#fff'
                                }}
                            />
                            <Bar dataKey={dataKey} fill={color} radius={[8, 8, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                );
            default: // line
                return (
                    <ResponsiveContainer width="100%" height={height}>
                        <LineChart data={data} role="img" aria-label={ariaLabel || `${title} line chart`}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey={xAxisKey} stroke="rgba(255,255,255,0.5)" style={{ fontSize: '12px' }} />
                            <YAxis stroke="rgba(255,255,255,0.5)" style={{ fontSize: '12px' }} />
                            <Tooltip 
                                contentStyle={{ 
                                    backgroundColor: 'rgba(0,0,0,0.8)', 
                                    border: `1px solid ${color}`,
                                    borderRadius: '8px',
                                    color: '#fff'
                                }}
                            />
                            <Line 
                                type="monotone" 
                                dataKey={dataKey} 
                                stroke={color} 
                                strokeWidth={2}
                                dot={{ fill: color, r: 4 }}
                                activeDot={{ r: 6 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                );
        }
    };

    return (
        <motion.figure
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card border border-white/10 rounded-2xl p-4 space-y-3"
        >
            {(title || subtitle) && (
                <figcaption>
                    {title && <h3 className="font-semibold text-white text-sm">{title}</h3>}
                    {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
                    {ariaDescription && <p className="sr-only">{ariaDescription}</p>}
                    {!ariaDescription && <p className="sr-only">{generateDataDescription()}</p>}
                </figcaption>
            )}
            <div className="w-full">
                {renderChart()}
            </div>
        </motion.figure>
    );
};

export default MiniChart;

export enum LOG_TYPE {
  ERROR = 'ERROR',
  WARNING = 'WARNING',
  DEBUG = 'DEBUG',
  INFO = 'INFO',
}

const longest_log_type_length = Math.max(
  ...Object.values(LOG_TYPE).map((value) => value.length),
);

const format_time = (date = new Date()): string => {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return `${hours}:${minutes}:${seconds}`;
};

export const log = (type: LOG_TYPE, message: string) => {
  const time = format_time();
  const padded_type = type.padEnd(longest_log_type_length, ' ');

  console.log(`${time} ${padded_type}: ${message}`);
};

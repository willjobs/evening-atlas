export function daysInYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365;
}

// The U.S. rule is the second Sunday in March and the first in November.
export function usDaylightSavingDates(year) {
  const march = 8 + ((7 - new Date(Date.UTC(year, 2, 8)).getUTCDay()) % 7);
  const november = 1 + ((7 - new Date(Date.UTC(year, 10, 1)).getUTCDay()) % 7);
  return {
    start: `${year}-03-${String(march).padStart(2, "0")}`,
    end: `${year}-11-${String(november).padStart(2, "0")}`,
  };
}

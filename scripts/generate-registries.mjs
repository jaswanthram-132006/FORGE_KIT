import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const registryDir = path.resolve(__dirname, '../src/registry');

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function makeTool({
  id,
  name,
  slug,
  category,
  engine,
  description,
  tags,
  aliases,
  icon,
  popular = false,
  config
}) {
  const finalSlug = slug || slugify(id || name);
  const finalId = id || finalSlug;
  return {
    id: finalId,
    name,
    slug: finalSlug,
    category,
    engine,
    description,
    tags,
    aliases,
    icon,
    popular,
    config,
    seo: {
      title: `${name} – ForgeKit`,
      description
    }
  };
}

/* -------------------------------------------------------------------------- */
/* 1. CONVERTERS (130+ tools)                                                 */
/* -------------------------------------------------------------------------- */
function buildConverters() {
  const families = [
    {
      id: 'length-converter',
      name: 'Length Converter',
      slug: 'length-converter',
      dimension: 'length',
      mode: 'linear',
      defaultFrom: 'm',
      defaultTo: 'ft',
      defaultValue: 1,
      defaultPrecision: 6,
      icon: 'Ruler',
      popular: true,
      description: 'Convert instantaneously between meters, kilometers, centimeters, millimeters, miles, yards, feet, inches, and nautical miles.',
      tags: ['length', 'distance', 'meters', 'feet', 'miles', 'inches', 'km', 'cm', 'unit'],
      aliases: ['distance converter', 'm to ft', 'km to miles', 'cm to inches', 'unit length'],
      units: [
        { id: 'm', label: 'Meter', symbol: 'm', factor: 1 },
        { id: 'km', label: 'Kilometer', symbol: 'km', factor: 1000 },
        { id: 'cm', label: 'Centimeter', symbol: 'cm', factor: 0.01 },
        { id: 'mm', label: 'Millimeter', symbol: 'mm', factor: 0.001 },
        { id: 'mi', label: 'Mile', symbol: 'mi', factor: 1609.344 },
        { id: 'yd', label: 'Yard', symbol: 'yd', factor: 0.9144 },
        { id: 'ft', label: 'Foot', symbol: 'ft', factor: 0.3048 },
        { id: 'in', label: 'Inch', symbol: 'in', factor: 0.0254 },
        { id: 'nmi', label: 'Nautical Mile', symbol: 'nmi', factor: 1852 }
      ],
      pairs: [
        ['km', 'mi', 'Kilometers to Miles Converter', 'km-to-miles'],
        ['mi', 'km', 'Miles to Kilometers Converter', 'miles-to-km'],
        ['cm', 'in', 'Centimeters to Inches Converter', 'cm-to-inches'],
        ['in', 'cm', 'Inches to Centimeters Converter', 'inches-to-cm'],
        ['m', 'ft', 'Meters to Feet Converter', 'meters-to-feet'],
        ['ft', 'm', 'Feet to Meters Converter', 'feet-to-meters'],
        ['mm', 'in', 'Millimeters to Inches Converter', 'mm-to-inches'],
        ['in', 'mm', 'Inches to Millimeters Converter', 'inches-to-mm'],
        ['ft', 'in', 'Feet to Inches Converter', 'feet-to-inches'],
        ['yd', 'm', 'Yards to Meters Converter', 'yards-to-meters'],
        ['nmi', 'km', 'Nautical Miles to Kilometers Converter', 'nautical-miles-to-km'],
        ['km', 'm', 'Kilometers to Meters Converter', 'km-to-meters']
      ]
    },
    {
      id: 'mass-weight-converter',
      name: 'Mass & Weight Converter',
      slug: 'mass-weight-converter',
      dimension: 'mass',
      mode: 'linear',
      defaultFrom: 'kg',
      defaultTo: 'lb',
      defaultValue: 1,
      defaultPrecision: 5,
      icon: 'Scale',
      popular: true,
      description: 'Convert between kilograms, grams, milligrams, pounds, ounces, metric tons, and stones with high decimal accuracy.',
      tags: ['mass', 'weight', 'kg', 'pounds', 'lb', 'grams', 'ounces', 'stone', 'ton'],
      aliases: ['weight converter', 'kg to lbs', 'lbs to kg', 'grams to ounces', 'stone to kg'],
      units: [
        { id: 'kg', label: 'Kilogram', symbol: 'kg', factor: 1 },
        { id: 'g', label: 'Gram', symbol: 'g', factor: 0.001 },
        { id: 'mg', label: 'Milligram', symbol: 'mg', factor: 0.000001 },
        { id: 'lb', label: 'Pound', symbol: 'lb', factor: 0.45359237 },
        { id: 'oz', label: 'Ounce', symbol: 'oz', factor: 0.028349523125 },
        { id: 't', label: 'Metric Ton', symbol: 't', factor: 1000 },
        { id: 'st', label: 'Stone', symbol: 'st', factor: 6.35029318 }
      ],
      pairs: [
        ['kg', 'lb', 'Kilograms to Pounds (kg to lbs)', 'kg-to-lbs'],
        ['lb', 'kg', 'Pounds to Kilograms (lbs to kg)', 'lbs-to-kg'],
        ['g', 'oz', 'Grams to Ounces Converter', 'grams-to-ounces'],
        ['oz', 'g', 'Ounces to Grams Converter', 'ounces-to-grams'],
        ['kg', 'g', 'Kilograms to Grams Converter', 'kg-to-grams'],
        ['g', 'mg', 'Grams to Milligrams Converter', 'grams-to-mg'],
        ['st', 'kg', 'Stone to Kilograms Converter', 'stone-to-kg'],
        ['t', 'lb', 'Metric Tons to Pounds Converter', 'tons-to-lbs']
      ]
    },
    {
      id: 'temperature-converter',
      name: 'Temperature Converter',
      slug: 'temperature-converter',
      dimension: 'temperature',
      mode: 'affine',
      defaultFrom: 'C',
      defaultTo: 'F',
      defaultValue: 25,
      defaultPrecision: 2,
      icon: 'Thermometer',
      popular: true,
      description: 'Convert accurately between Celsius (°C), Fahrenheit (°F), and Kelvin (K) using exact affine temperature scales.',
      tags: ['temperature', 'celsius', 'fahrenheit', 'kelvin', 'weather', 'science'],
      aliases: ['c to f', 'f to c', 'celsius to fahrenheit', 'kelvin converter', 'temp converter'],
      units: [
        { id: 'C', label: 'Celsius', symbol: '°C', toBaseOffset: 0, scaleNum: 1, scaleDen: 1 },
        { id: 'F', label: 'Fahrenheit', symbol: '°F', toBaseOffset: 32, scaleNum: 5, scaleDen: 9 },
        { id: 'K', label: 'Kelvin', symbol: 'K', toBaseOffset: 273.15, scaleNum: 1, scaleDen: 1 }
      ],
      pairs: [
        ['C', 'F', 'Celsius to Fahrenheit (°C to °F)', 'celsius-to-fahrenheit'],
        ['F', 'C', 'Fahrenheit to Celsius (°F to °C)', 'fahrenheit-to-celsius'],
        ['C', 'K', 'Celsius to Kelvin (°C to K)', 'celsius-to-kelvin'],
        ['K', 'C', 'Kelvin to Celsius (K to °C)', 'kelvin-to-celsius'],
        ['F', 'K', 'Fahrenheit to Kelvin (°F to K)', 'fahrenheit-to-kelvin']
      ]
    },
    {
      id: 'data-size-converter',
      name: 'Data Size Converter',
      slug: 'data-size-converter',
      dimension: 'data size',
      mode: 'linear',
      defaultFrom: 'GiB',
      defaultTo: 'MiB',
      defaultValue: 1,
      defaultPrecision: 4,
      icon: 'HardDrive',
      popular: false,
      description: 'Convert digital storage units across SI decimal (B, KB, MB, GB, TB, PB) and IEC binary (KiB, MiB, GiB) standards.',
      tags: ['data', 'storage', 'bytes', 'kb', 'mb', 'gb', 'tb', 'pb', 'kib', 'mib', 'gib'],
      aliases: ['file size converter', 'mb to gb', 'gib to mib', 'bytes converter', 'storage units'],
      units: [
        { id: 'B', label: 'Byte', symbol: 'B', factor: 1 },
        { id: 'KB', label: 'Kilobyte (SI)', symbol: 'KB', factor: 1000 },
        { id: 'MB', label: 'Megabyte (SI)', symbol: 'MB', factor: 1000000 },
        { id: 'GB', label: 'Gigabyte (SI)', symbol: 'GB', factor: 1000000000 },
        { id: 'TB', label: 'Terabyte (SI)', symbol: 'TB', factor: 1000000000000 },
        { id: 'PB', label: 'Petabyte (SI)', symbol: 'PB', factor: 1000000000000000 },
        { id: 'KiB', label: 'Kibibyte (IEC)', symbol: 'KiB', factor: 1024 },
        { id: 'MiB', label: 'Mebibyte (IEC)', symbol: 'MiB', factor: 1048576 },
        { id: 'GiB', label: 'Gibibyte (IEC)', symbol: 'GiB', factor: 1073741824 }
      ],
      pairs: [
        ['GB', 'MB', 'Gigabytes to Megabytes (GB to MB)', 'gb-to-mb'],
        ['MB', 'GB', 'Megabytes to Gigabytes (MB to GB)', 'mb-to-gb'],
        ['TB', 'GB', 'Terabytes to Gigabytes (TB to GB)', 'tb-to-gb'],
        ['MB', 'KB', 'Megabytes to Kilobytes (MB to KB)', 'mb-to-kb'],
        ['KB', 'B', 'Kilobytes to Bytes (KB to B)', 'kb-to-bytes'],
        ['GiB', 'MiB', 'Gibibytes to Mebibytes (GiB to MiB)', 'gib-to-mib'],
        ['GiB', 'GB', 'Gibibytes to Gigabytes (GiB to GB)', 'gib-to-gb'],
        ['PB', 'TB', 'Petabytes to Terabytes (PB to TB)', 'pb-to-tb']
      ]
    },
    {
      id: 'land-area-converter',
      name: 'Land Area Converter (India & Global)',
      slug: 'land-area-converter',
      dimension: 'land area',
      mode: 'linear',
      defaultFrom: 'acre',
      defaultTo: 'cent',
      defaultValue: 1,
      defaultPrecision: 4,
      icon: 'Map',
      popular: true,
      description: 'Convert real estate and agricultural land units across sq ft, sq m, acre, hectare, cent, guntha, bigha, and ground.',
      tags: ['area', 'land', 'sqft', 'acre', 'hectare', 'cent', 'guntha', 'bigha', 'ground', 'india'],
      aliases: ['acre to cent', 'sqft to sqm', 'guntha to sqft', 'bigha converter', 'plot area'],
      units: [
        { id: 'sqft', label: 'Square Foot', symbol: 'sq ft', factor: 1 },
        { id: 'sqm', label: 'Square Meter', symbol: 'sq m', factor: 10.763910416709722 },
        { id: 'acre', label: 'Acre', symbol: 'acre', factor: 43560 },
        { id: 'hectare', label: 'Hectare', symbol: 'ha', factor: 107639.10416709722 },
        { id: 'cent', label: 'Cent', symbol: 'cent', factor: 435.6 },
        { id: 'guntha', label: 'Guntha', symbol: 'guntha', factor: 1089 },
        { id: 'bigha', label: 'Bigha (Pucca)', symbol: 'bigha', factor: 27225 },
        { id: 'ground', label: 'Ground', symbol: 'ground', factor: 2400 }
      ],
      pairs: [
        ['sqft', 'cent', 'Sq Ft to Cent Converter', 'sqft-to-cent'],
        ['cent', 'sqft', 'Cent to Sq Ft Converter', 'cent-to-sqft'],
        ['acre', 'hectare', 'Acre to Hectare Converter', 'acre-to-hectare'],
        ['hectare', 'acre', 'Hectare to Acre Converter', 'hectare-to-acre'],
        ['acre', 'sqft', 'Acre to Square Feet Converter', 'acre-to-sqft'],
        ['sqft', 'sqm', 'Square Feet to Square Meters', 'sqft-to-sqm'],
        ['sqm', 'sqft', 'Square Meters to Square Feet', 'sqm-to-sqft'],
        ['guntha', 'sqft', 'Guntha to Square Feet', 'guntha-to-sqft'],
        ['bigha', 'acre', 'Bigha to Acre Converter', 'bigha-to-acre'],
        ['ground', 'sqft', 'Ground to Square Feet', 'ground-to-sqft'],
        ['acre', 'cent', 'Acre to Cent Converter', 'acre-to-cent']
      ]
    },
    {
      id: 'speed-converter',
      name: 'Speed Converter',
      slug: 'speed-converter',
      dimension: 'speed',
      mode: 'linear',
      defaultFrom: 'kmh',
      defaultTo: 'mph',
      defaultValue: 100,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert speed and velocity between km/h, mph, m/s, knots, ft/s, and Mach.',
      tags: ['speed', 'velocity', 'mph', 'kmh', 'knots', 'mach'],
      aliases: ['velocity converter', 'kmh to mph', 'mph to kmh'],
      units: [
        { id: 'ms', label: 'Meter / second', symbol: 'm/s', factor: 1 },
        { id: 'kmh', label: 'Kilometer / hour', symbol: 'km/h', factor: 0.2777777777777778 },
        { id: 'mph', label: 'Mile / hour', symbol: 'mph', factor: 0.44704 },
        { id: 'kn', label: 'Knot', symbol: 'kn', factor: 0.5144444444444445 },
        { id: 'fts', label: 'Foot / second', symbol: 'ft/s', factor: 0.3048 },
        { id: 'mach', label: 'Mach (ISA Sea Level)', symbol: 'Mach', factor: 340.29 }
      ],
      pairs: [
        ['kmh', 'mph', 'km/h to mph Converter', 'kmh-to-mph'],
        ['mph', 'kmh', 'mph to km/h Converter', 'mph-to-kmh'],
        ['ms', 'kmh', 'm/s to km/h Converter', 'ms-to-kmh'],
        ['kn', 'kmh', 'Knots to km/h Converter', 'knots-to-kmh'],
        ['kn', 'mph', 'Knots to mph Converter', 'knots-to-mph'],
        ['mach', 'kmh', 'Mach to km/h Converter', 'mach-to-kmh']
      ]
    },
    {
      id: 'area-converter',
      name: 'Area Converter',
      slug: 'area-converter',
      dimension: 'area',
      mode: 'linear',
      defaultFrom: 'sqm',
      defaultTo: 'sqft',
      defaultValue: 100,
      defaultPrecision: 4,
      icon: 'Map',
      description: 'Convert surface area across square meters, square kilometers, square feet, square yards, square miles, acres, and hectares.',
      tags: ['area', 'surface', 'sqm', 'sqft', 'sqkm', 'sqmi'],
      aliases: ['surface area converter', 'sq km to sq miles'],
      units: [
        { id: 'sqm', label: 'Square Meter', symbol: 'm²', factor: 1 },
        { id: 'sqkm', label: 'Square Kilometer', symbol: 'km²', factor: 1000000 },
        { id: 'sqcm', label: 'Square Centimeter', symbol: 'cm²', factor: 0.0001 },
        { id: 'sqft', label: 'Square Foot', symbol: 'ft²', factor: 0.09290304 },
        { id: 'sqyd', label: 'Square Yard', symbol: 'yd²', factor: 0.83612736 },
        { id: 'sqin', label: 'Square Inch', symbol: 'in²', factor: 0.00064516 },
        { id: 'sqmi', label: 'Square Mile', symbol: 'mi²', factor: 2589988.110336 },
        { id: 'ha', label: 'Hectare', symbol: 'ha', factor: 10000 },
        { id: 'ac', label: 'Acre', symbol: 'ac', factor: 4046.8564224 }
      ],
      pairs: [
        ['sqkm', 'sqmi', 'Square Km to Square Miles', 'sqkm-to-sqmiles'],
        ['sqyd', 'sqft', 'Square Yards to Square Feet', 'sqyd-to-sqft'],
        ['sqin', 'sqcm', 'Square Inches to Square Cm', 'sqin-to-sqcm']
      ]
    },
    {
      id: 'volume-converter',
      name: 'Volume & Capacity Converter',
      slug: 'volume-converter',
      dimension: 'volume',
      mode: 'linear',
      defaultFrom: 'L',
      defaultTo: 'gal_us',
      defaultValue: 10,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert liquid and cubic volume across liters, milliliters, cubic meters, US/UK gallons, quarts, pints, cups, and fluid ounces.',
      tags: ['volume', 'capacity', 'liters', 'gallons', 'ml', 'cubic meters'],
      aliases: ['liquid converter', 'liters to gallons', 'ml to oz'],
      units: [
        { id: 'L', label: 'Liter', symbol: 'L', factor: 1 },
        { id: 'mL', label: 'Milliliter', symbol: 'mL', factor: 0.001 },
        { id: 'm3', label: 'Cubic Meter', symbol: 'm³', factor: 1000 },
        { id: 'gal_us', label: 'Gallon (US)', symbol: 'gal', factor: 3.785411784 },
        { id: 'gal_uk', label: 'Gallon (Imperial)', symbol: 'imp gal', factor: 4.54609 },
        { id: 'qt', label: 'Quart (US)', symbol: 'qt', factor: 0.946352946 },
        { id: 'pt', label: 'Pint (US)', symbol: 'pt', factor: 0.473176473 },
        { id: 'cup', label: 'Cup (US)', symbol: 'cup', factor: 0.2365882365 },
        { id: 'floz', label: 'Fluid Ounce (US)', symbol: 'fl oz', factor: 0.0295735295625 }
      ],
      pairs: [
        ['L', 'gal_us', 'Liters to Gallons (US)', 'liters-to-gallons'],
        ['gal_us', 'L', 'Gallons (US) to Liters', 'gallons-to-liters'],
        ['mL', 'floz', 'Milliliters to Fluid Ounces', 'ml-to-fl-oz'],
        ['floz', 'mL', 'Fluid Ounces to Milliliters', 'fl-oz-to-ml'],
        ['m3', 'L', 'Cubic Meters to Liters', 'cubic-meters-to-liters'],
        ['L', 'mL', 'Liters to Milliliters', 'liters-to-ml']
      ]
    },
    {
      id: 'pressure-converter',
      name: 'Pressure Converter',
      slug: 'pressure-converter',
      dimension: 'pressure',
      mode: 'linear',
      defaultFrom: 'psi',
      defaultTo: 'bar',
      defaultValue: 32,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert pressure values across Pascal (Pa), kPa, MPa, bar, PSI, atm, mmHg, and Torr.',
      tags: ['pressure', 'psi', 'bar', 'kpa', 'pascal', 'atm', 'mmhg'],
      aliases: ['psi to bar', 'bar to psi', 'kpa to psi'],
      units: [
        { id: 'Pa', label: 'Pascal', symbol: 'Pa', factor: 1 },
        { id: 'kPa', label: 'Kilopascal', symbol: 'kPa', factor: 1000 },
        { id: 'MPa', label: 'Megapascal', symbol: 'MPa', factor: 1000000 },
        { id: 'bar', label: 'Bar', symbol: 'bar', factor: 100000 },
        { id: 'psi', label: 'PSI', symbol: 'psi', factor: 6894.757293168 },
        { id: 'atm', label: 'Atmosphere', symbol: 'atm', factor: 101325 },
        { id: 'mmHg', label: 'mmHg', symbol: 'mmHg', factor: 133.322387415 },
        { id: 'torr', label: 'Torr', symbol: 'Torr', factor: 133.322368421 }
      ],
      pairs: [
        ['psi', 'bar', 'PSI to Bar Converter', 'psi-to-bar'],
        ['bar', 'psi', 'Bar to PSI Converter', 'bar-to-psi'],
        ['kPa', 'psi', 'kPa to PSI Converter', 'kpa-to-psi'],
        ['atm', 'kPa', 'Atmosphere to kPa Converter', 'atm-to-kpa'],
        ['mmHg', 'kPa', 'mmHg to kPa Converter', 'mmhg-to-kpa']
      ]
    },
    {
      id: 'energy-converter',
      name: 'Energy & Work Converter',
      slug: 'energy-converter',
      dimension: 'energy',
      mode: 'linear',
      defaultFrom: 'kcal',
      defaultTo: 'kJ',
      defaultValue: 1,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert energy units between Joules, kJ, MJ, calories, kcal, Wh, kWh, BTU, and electron-volts.',
      tags: ['energy', 'joules', 'calories', 'kcal', 'kwh', 'btu', 'ev'],
      aliases: ['kcal to kj', 'kwh to joules', 'calories to joules'],
      units: [
        { id: 'J', label: 'Joule', symbol: 'J', factor: 1 },
        { id: 'kJ', label: 'Kilojoule', symbol: 'kJ', factor: 1000 },
        { id: 'MJ', label: 'Megajoule', symbol: 'MJ', factor: 1000000 },
        { id: 'cal', label: 'Calorie (th)', symbol: 'cal', factor: 4.184 },
        { id: 'kcal', label: 'Kilocalorie', symbol: 'kcal', factor: 4184 },
        { id: 'Wh', label: 'Watt-hour', symbol: 'Wh', factor: 3600 },
        { id: 'kWh', label: 'Kilowatt-hour', symbol: 'kWh', factor: 3600000 },
        { id: 'BTU', label: 'BTU (IT)', symbol: 'BTU', factor: 1055.05585262 },
        { id: 'eV', label: 'Electron-volt', symbol: 'eV', factor: 1.602176634e-19 }
      ],
      pairs: [
        ['kcal', 'kJ', 'Kilocalories to Kilojoules (kcal to kJ)', 'kcal-to-kj'],
        ['kJ', 'kcal', 'Kilojoules to Kilocalories (kJ to kcal)', 'kj-to-kcal'],
        ['kWh', 'J', 'kWh to Joules Converter', 'kwh-to-joules'],
        ['BTU', 'kWh', 'BTU to kWh Converter', 'btu-to-kwh']
      ]
    },
    {
      id: 'power-converter',
      name: 'Power Converter',
      slug: 'power-converter',
      dimension: 'power',
      mode: 'linear',
      defaultFrom: 'W',
      defaultTo: 'hp',
      defaultValue: 1000,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert mechanical and electrical power across Watts, kW, MW, Horsepower, and BTU/hour.',
      tags: ['power', 'watts', 'kilowatts', 'horsepower', 'hp', 'btu'],
      aliases: ['watts to hp', 'hp to kw', 'kw to hp'],
      units: [
        { id: 'W', label: 'Watt', symbol: 'W', factor: 1 },
        { id: 'kW', label: 'Kilowatt', symbol: 'kW', factor: 1000 },
        { id: 'MW', label: 'Megawatt', symbol: 'MW', factor: 1000000 },
        { id: 'hp', label: 'Horsepower (Mech)', symbol: 'hp', factor: 745.699871582 },
        { id: 'hp_m', label: 'Horsepower (Metric PS)', symbol: 'PS', factor: 735.49875 },
        { id: 'btuh', label: 'BTU / hour', symbol: 'BTU/h', factor: 0.29307107 }
      ],
      pairs: [
        ['W', 'hp', 'Watts to Horsepower (W to hp)', 'watts-to-hp'],
        ['hp', 'kW', 'Horsepower to Kilowatts (hp to kW)', 'hp-to-kw'],
        ['kW', 'hp', 'Kilowatts to Horsepower (kW to hp)', 'kw-to-hp']
      ]
    },
    {
      id: 'force-converter',
      name: 'Force Converter',
      slug: 'force-converter',
      dimension: 'force',
      mode: 'linear',
      defaultFrom: 'N',
      defaultTo: 'lbf',
      defaultValue: 100,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert force measurements across Newtons, kilonewtons, pound-force, kilogram-force, and dynes.',
      tags: ['force', 'newton', 'lbf', 'kgf', 'dyne', 'physics'],
      aliases: ['newtons to lbf', 'kgf to newtons'],
      units: [
        { id: 'N', label: 'Newton', symbol: 'N', factor: 1 },
        { id: 'kN', label: 'Kilonewton', symbol: 'kN', factor: 1000 },
        { id: 'lbf', label: 'Pound-force', symbol: 'lbf', factor: 4.448221615 },
        { id: 'kgf', label: 'Kilogram-force', symbol: 'kgf', factor: 9.80665 },
        { id: 'dyn', label: 'Dyne', symbol: 'dyn', factor: 0.00001 }
      ],
      pairs: [
        ['N', 'lbf', 'Newtons to Pound-force', 'newtons-to-lbf'],
        ['kgf', 'N', 'Kilogram-force to Newtons', 'kgf-to-newtons']
      ]
    },
    {
      id: 'torque-converter',
      name: 'Torque Converter',
      slug: 'torque-converter',
      dimension: 'torque',
      mode: 'linear',
      defaultFrom: 'Nm',
      defaultTo: 'lbft',
      defaultValue: 100,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert rotational torque across Newton-meters, lb-ft, lb-in, and kgf-m.',
      tags: ['torque', 'nm', 'lbft', 'automotive', 'engineering'],
      aliases: ['nm to lb ft', 'lb ft to nm'],
      units: [
        { id: 'Nm', label: 'Newton-meter', symbol: 'N·m', factor: 1 },
        { id: 'kNm', label: 'Kilonewton-meter', symbol: 'kN·m', factor: 1000 },
        { id: 'lbft', label: 'Pound-foot', symbol: 'lb·ft', factor: 1.355817948 },
        { id: 'lbin', label: 'Pound-inch', symbol: 'lb·in', factor: 0.112984829 },
        { id: 'kgfm', label: 'Kilogram-force meter', symbol: 'kgf·m', factor: 9.80665 }
      ],
      pairs: [
        ['Nm', 'lbft', 'Nm to lb-ft Torque Converter', 'nm-to-lb-ft'],
        ['lbft', 'Nm', 'lb-ft to Nm Torque Converter', 'lb-ft-to-nm']
      ]
    },
    {
      id: 'time-unit-converter',
      name: 'Time Unit Converter',
      slug: 'time-unit-converter',
      dimension: 'time',
      mode: 'linear',
      defaultFrom: 'hr',
      defaultTo: 'min',
      defaultValue: 1,
      defaultPrecision: 4,
      icon: 'CalendarClock',
      description: 'Convert durations across nanoseconds, microseconds, milliseconds, seconds, minutes, hours, days, weeks, and years.',
      tags: ['time', 'seconds', 'minutes', 'hours', 'days', 'weeks', 'ms'],
      aliases: ['ms to seconds', 'hours to minutes', 'days to hours'],
      units: [
        { id: 'ns', label: 'Nanosecond', symbol: 'ns', factor: 1e-9 },
        { id: 'us', label: 'Microsecond', symbol: 'µs', factor: 1e-6 },
        { id: 'ms', label: 'Millisecond', symbol: 'ms', factor: 0.001 },
        { id: 's', label: 'Second', symbol: 's', factor: 1 },
        { id: 'min', label: 'Minute', symbol: 'min', factor: 60 },
        { id: 'hr', label: 'Hour', symbol: 'hr', factor: 3600 },
        { id: 'day', label: 'Day', symbol: 'd', factor: 86400 },
        { id: 'wk', label: 'Week', symbol: 'wk', factor: 604800 },
        { id: 'yr', label: 'Year (365d)', symbol: 'yr', factor: 31536000 }
      ],
      pairs: [
        ['ms', 's', 'Milliseconds to Seconds Converter', 'ms-to-seconds'],
        ['s', 'min', 'Seconds to Minutes Converter', 'seconds-to-minutes'],
        ['hr', 's', 'Hours to Seconds Converter', 'hours-to-seconds'],
        ['day', 'hr', 'Days to Hours Converter', 'days-to-hours']
      ]
    },
    {
      id: 'frequency-converter',
      name: 'Frequency Converter',
      slug: 'frequency-converter',
      dimension: 'frequency',
      mode: 'linear',
      defaultFrom: 'MHz',
      defaultTo: 'Hz',
      defaultValue: 2.4,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert frequency across Hertz (Hz), kHz, MHz, GHz, and revolutions per minute (RPM).',
      tags: ['frequency', 'hertz', 'hz', 'mhz', 'ghz', 'rpm'],
      aliases: ['hz to mhz', 'rpm to hz'],
      units: [
        { id: 'Hz', label: 'Hertz', symbol: 'Hz', factor: 1 },
        { id: 'kHz', label: 'Kilohertz', symbol: 'kHz', factor: 1000 },
        { id: 'MHz', label: 'Megahertz', symbol: 'MHz', factor: 1000000 },
        { id: 'GHz', label: 'Gigahertz', symbol: 'GHz', factor: 1000000000 },
        { id: 'rpm', label: 'RPM', symbol: 'rpm', factor: 1 / 60 }
      ],
      pairs: [
        ['GHz', 'MHz', 'GHz to MHz Converter', 'ghz-to-mhz'],
        ['rpm', 'Hz', 'RPM to Hertz Converter', 'rpm-to-hz']
      ]
    },
    {
      id: 'angle-converter',
      name: 'Angle Converter',
      slug: 'angle-converter',
      dimension: 'angle',
      mode: 'linear',
      defaultFrom: 'deg',
      defaultTo: 'rad',
      defaultValue: 180,
      defaultPrecision: 6,
      icon: 'ArrowLeftRight',
      description: 'Convert plane angles between degrees, radians, gradians, arcminutes, arcseconds, and full turns.',
      tags: ['angle', 'degrees', 'radians', 'gradians', 'geometry', 'math'],
      aliases: ['degrees to radians', 'radians to degrees'],
      units: [
        { id: 'deg', label: 'Degree', symbol: '°', factor: 1 },
        { id: 'rad', label: 'Radian', symbol: 'rad', factor: 180 / Math.PI },
        { id: 'grad', label: 'Gradian', symbol: 'grad', factor: 0.9 },
        { id: 'arcmin', label: 'Arcminute', symbol: '′', factor: 1 / 60 },
        { id: 'arcsec', label: 'Arcsecond', symbol: '″', factor: 1 / 3600 },
        { id: 'turn', label: 'Turn / Revolution', symbol: 'turn', factor: 360 }
      ],
      pairs: [
        ['deg', 'rad', 'Degrees to Radians Converter', 'degrees-to-radians'],
        ['rad', 'deg', 'Radians to Degrees Converter', 'radians-to-degrees']
      ]
    },
    {
      id: 'data-transfer-rate-converter',
      name: 'Data Transfer Rate & Bandwidth Converter',
      slug: 'data-transfer-rate-converter',
      dimension: 'bandwidth',
      mode: 'linear',
      defaultFrom: 'Mbps',
      defaultTo: 'MBps',
      defaultValue: 100,
      defaultPrecision: 4,
      icon: 'HardDrive',
      description: 'Convert internet speeds and transfer rates between bps, Kbps, Mbps, Gbps, KB/s, MB/s, and GB/s.',
      tags: ['bandwidth', 'internet speed', 'mbps', 'gbps', 'mb/s', 'network'],
      aliases: ['mbps to mb/s', 'gbps to mbps', 'download speed converter'],
      units: [
        { id: 'bps', label: 'Bits / second', symbol: 'bps', factor: 1 },
        { id: 'Kbps', label: 'Kilobits / second', symbol: 'Kbps', factor: 1000 },
        { id: 'Mbps', label: 'Megabits / second', symbol: 'Mbps', factor: 1000000 },
        { id: 'Gbps', label: 'Gigabits / second', symbol: 'Gbps', factor: 1000000000 },
        { id: 'KBps', label: 'Kilobytes / second', symbol: 'KB/s', factor: 8000 },
        { id: 'MBps', label: 'Megabytes / second', symbol: 'MB/s', factor: 8000000 },
        { id: 'GBps', label: 'Gigabytes / second', symbol: 'GB/s', factor: 8000000000 }
      ],
      pairs: [
        ['Mbps', 'MBps', 'Mbps to MB/s Converter', 'mbps-to-mbs'],
        ['Gbps', 'Mbps', 'Gbps to Mbps Converter', 'gbps-to-mbps']
      ]
    },
    {
      id: 'fuel-economy-converter',
      name: 'Fuel Economy Converter',
      slug: 'fuel-economy-converter',
      dimension: 'fuel economy',
      mode: 'linear',
      defaultFrom: 'kmL',
      defaultTo: 'mpg_us',
      defaultValue: 18,
      defaultPrecision: 3,
      icon: 'ArrowLeftRight',
      description: 'Convert vehicle mileage across km/L, US MPG, and Imperial UK MPG.',
      tags: ['fuel', 'mileage', 'mpg', 'km/l', 'car', 'economy'],
      aliases: ['km/l to mpg', 'mpg to km/l'],
      units: [
        { id: 'kmL', label: 'Kilometers / Liter', symbol: 'km/L', factor: 1 },
        { id: 'mpg_us', label: 'Miles / Gallon (US)', symbol: 'mpg US', factor: 0.425143707 },
        { id: 'mpg_uk', label: 'Miles / Gallon (UK)', symbol: 'mpg UK', factor: 0.35400619 }
      ],
      pairs: [
        ['kmL', 'mpg_us', 'km/L to MPG Converter', 'kml-to-mpg'],
        ['mpg_us', 'kmL', 'MPG to km/L Converter', 'mpg-to-kml']
      ]
    },
    {
      id: 'l100km-mpg-inverse-converter',
      name: 'L/100km ↔ MPG Inverse Fuel Converter',
      slug: 'l100km-mpg-inverse-converter',
      dimension: 'fuel consumption',
      mode: 'inverse',
      defaultFrom: 'l100km',
      defaultTo: 'mpg_us',
      defaultValue: 6.5,
      defaultPrecision: 2,
      icon: 'ArrowLeftRight',
      description: 'Convert inverse fuel consumption (L/100km) to US MPG and UK MPG accurately.',
      tags: ['l/100km', 'mpg', 'fuel consumption', 'inverse'],
      aliases: ['l/100km to mpg', 'mpg to l/100km'],
      units: [
        { id: 'l100km', label: 'Liters / 100km', symbol: 'L/100km', factor: 100 },
        { id: 'mpg_us', label: 'MPG (US)', symbol: 'mpg US', factor: 235.214583 },
        { id: 'mpg_uk', label: 'MPG (UK)', symbol: 'mpg UK', factor: 282.480936 }
      ],
      pairs: []
    },
    {
      id: 'density-converter',
      name: 'Density Converter',
      slug: 'density-converter',
      dimension: 'density',
      mode: 'linear',
      defaultFrom: 'kgm3',
      defaultTo: 'gcm3',
      defaultValue: 1000,
      defaultPrecision: 4,
      icon: 'Scale',
      description: 'Convert material density between kg/m³, g/cm³, g/L, lb/ft³, and lb/gal.',
      tags: ['density', 'kg/m3', 'g/cm3', 'physics', 'chemistry'],
      aliases: ['kg/m3 to g/cm3', 'density units'],
      units: [
        { id: 'kgm3', label: 'kg / m³', symbol: 'kg/m³', factor: 1 },
        { id: 'gcm3', label: 'g / cm³', symbol: 'g/cm³', factor: 1000 },
        { id: 'gL', label: 'g / Liter', symbol: 'g/L', factor: 1 },
        { id: 'lbft3', label: 'lb / ft³', symbol: 'lb/ft³', factor: 16.01846337 },
        { id: 'lbgal', label: 'lb / gal (US)', symbol: 'lb/gal', factor: 119.826427 }
      ],
      pairs: [['kgm3', 'gcm3', 'kg/m³ to g/cm³ Converter', 'kgm3-to-gcm3']]
    },
    {
      id: 'flow-rate-converter',
      name: 'Volumetric Flow Rate Converter',
      slug: 'flow-rate-converter',
      dimension: 'flow rate',
      mode: 'linear',
      defaultFrom: 'Lmin',
      defaultTo: 'GPM',
      defaultValue: 10,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert fluid flow rates across L/s, L/min, m³/h, US GPM, and CFM.',
      tags: ['flow rate', 'gpm', 'cfm', 'l/min', 'hydraulics'],
      aliases: ['l/min to gpm', 'cfm to m3/h'],
      units: [
        { id: 'Ls', label: 'Liter / second', symbol: 'L/s', factor: 1 },
        { id: 'Lmin', label: 'Liter / minute', symbol: 'L/min', factor: 1 / 60 },
        { id: 'm3h', label: 'Cubic Meter / hour', symbol: 'm³/h', factor: 1000 / 3600 },
        { id: 'GPM', label: 'Gallon / minute (US)', symbol: 'GPM', factor: 0.0630901964 },
        { id: 'CFM', label: 'Cubic Foot / minute', symbol: 'CFM', factor: 0.4719474432 }
      ],
      pairs: [['Lmin', 'GPM', 'L/min to GPM Converter', 'lmin-to-gpm']]
    },
    {
      id: 'illuminance-converter',
      name: 'Illuminance & Light Converter',
      slug: 'illuminance-converter',
      dimension: 'illuminance',
      mode: 'linear',
      defaultFrom: 'lux',
      defaultTo: 'fc',
      defaultValue: 500,
      defaultPrecision: 4,
      icon: 'Sparkles',
      description: 'Convert light illuminance between Lux, Foot-candles, Phot, and Nox.',
      tags: ['illuminance', 'lux', 'foot-candle', 'lighting', 'photography'],
      aliases: ['lux to foot-candle', 'light meter converter'],
      units: [
        { id: 'lux', label: 'Lux', symbol: 'lx', factor: 1 },
        { id: 'fc', label: 'Foot-candle', symbol: 'fc', factor: 10.763910417 },
        { id: 'phot', label: 'Phot', symbol: 'ph', factor: 10000 },
        { id: 'nox', label: 'Nox', symbol: 'nx', factor: 0.001 }
      ],
      pairs: [['lux', 'fc', 'Lux to Foot-candles Converter', 'lux-to-foot-candles']]
    },
    {
      id: 'radiation-dose-converter',
      name: 'Radiation Dose Converter',
      slug: 'radiation-dose-converter',
      dimension: 'radiation',
      mode: 'linear',
      defaultFrom: 'mSv',
      defaultTo: 'mrem',
      defaultValue: 1,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert absorbed and equivalent radiation doses across Sievert (Sv), mSv, µSv, rem, mrem, Gray (Gy), and rad.',
      tags: ['radiation', 'sievert', 'msv', 'rem', 'gray', 'physics'],
      aliases: ['msv to mrem', 'sv to rem'],
      units: [
        { id: 'Sv', label: 'Sievert', symbol: 'Sv', factor: 1 },
        { id: 'mSv', label: 'Millisievert', symbol: 'mSv', factor: 0.001 },
        { id: 'uSv', label: 'Microsievert', symbol: 'µSv', factor: 0.000001 },
        { id: 'rem', label: 'Rem', symbol: 'rem', factor: 0.01 },
        { id: 'mrem', label: 'Millirem', symbol: 'mrem', factor: 0.00001 },
        { id: 'Gy', label: 'Gray', symbol: 'Gy', factor: 1 },
        { id: 'rad', label: 'Rad', symbol: 'rad', factor: 0.01 }
      ],
      pairs: [['mSv', 'mrem', 'Millisievert to Millirem', 'msv-to-mrem']]
    },
    {
      id: 'viscosity-converter',
      name: 'Dynamic Viscosity Converter',
      slug: 'viscosity-converter',
      dimension: 'viscosity',
      mode: 'linear',
      defaultFrom: 'cP',
      defaultTo: 'Pas',
      defaultValue: 1,
      defaultPrecision: 6,
      icon: 'ArrowLeftRight',
      description: 'Convert dynamic viscosity across Pascal-seconds (Pa·s), mPa·s, Poise (P), and Centipoise (cP).',
      tags: ['viscosity', 'centipoise', 'poise', 'pas', 'fluid'],
      aliases: ['cp to pas', 'viscosity units'],
      units: [
        { id: 'Pas', label: 'Pascal-second', symbol: 'Pa·s', factor: 1 },
        { id: 'mPas', label: 'Millipascal-second', symbol: 'mPa·s', factor: 0.001 },
        { id: 'P', label: 'Poise', symbol: 'P', factor: 0.1 },
        { id: 'cP', label: 'Centipoise', symbol: 'cP', factor: 0.001 }
      ],
      pairs: []
    },
    {
      id: 'magnetic-flux-converter',
      name: 'Magnetic Flux Converter',
      slug: 'magnetic-flux-converter',
      dimension: 'magnetic flux',
      mode: 'linear',
      defaultFrom: 'Wb',
      defaultTo: 'Mx',
      defaultValue: 1,
      defaultPrecision: 4,
      icon: 'ArrowLeftRight',
      description: 'Convert magnetic flux across Weber (Wb), Milliweber (mWb), Microweber (µWb), and Maxwell (Mx).',
      tags: ['magnetic flux', 'weber', 'maxwell', 'physics', 'electromagnetism'],
      aliases: ['weber to maxwell'],
      units: [
        { id: 'Wb', label: 'Weber', symbol: 'Wb', factor: 1 },
        { id: 'mWb', label: 'Milliweber', symbol: 'mWb', factor: 0.001 },
        { id: 'uWb', label: 'Microweber', symbol: 'µWb', factor: 0.000001 },
        { id: 'Mx', label: 'Maxwell', symbol: 'Mx', factor: 1e-8 }
      ],
      pairs: []
    },
    {
      id: 'electric-charge-converter',
      name: 'Electric Charge & Battery Capacity Converter',
      slug: 'electric-charge-converter',
      dimension: 'electric charge',
      mode: 'linear',
      defaultFrom: 'mAh',
      defaultTo: 'C',
      defaultValue: 5000,
      defaultPrecision: 2,
      icon: 'ArrowLeftRight',
      description: 'Convert electric charge and battery capacity across Coulomb (C), mC, µC, Ampere-hour (Ah), mAh, and Faraday.',
      tags: ['electric charge', 'coulomb', 'mah', 'ah', 'battery'],
      aliases: ['mah to coulombs', 'ah to mah'],
      units: [
        { id: 'C', label: 'Coulomb', symbol: 'C', factor: 1 },
        { id: 'mC', label: 'Millicoulomb', symbol: 'mC', factor: 0.001 },
        { id: 'uC', label: 'Microcoulomb', symbol: 'µC', factor: 0.000001 },
        { id: 'Ah', label: 'Ampere-hour', symbol: 'Ah', factor: 3600 },
        { id: 'mAh', label: 'Milliampere-hour', symbol: 'mAh', factor: 3.6 },
        { id: 'F', label: 'Faraday', symbol: 'F', factor: 96485.33212 }
      ],
      pairs: [['mAh', 'Ah', 'mAh to Ah Battery Converter', 'mah-to-ah']]
    },
    {
      id: 'cooking-volume-converter',
      name: 'Cooking Measurement Converter',
      slug: 'cooking-volume-converter',
      dimension: 'cooking',
      mode: 'linear',
      defaultFrom: 'cup',
      defaultTo: 'mL',
      defaultValue: 1,
      defaultPrecision: 2,
      icon: 'ArrowLeftRight',
      description: 'Convert kitchen and baking volumes across US cups, metric cups, tablespoons, teaspoons, fluid ounces, and milliliters.',
      tags: ['cooking', 'baking', 'cups', 'tablespoon', 'teaspoon', 'ml'],
      aliases: ['cups to ml', 'tbsp to tsp', 'kitchen converter'],
      units: [
        { id: 'mL', label: 'Milliliter', symbol: 'mL', factor: 1 },
        { id: 'tsp', label: 'Teaspoon (US)', symbol: 'tsp', factor: 4.92892159375 },
        { id: 'tbsp', label: 'Tablespoon (US)', symbol: 'tbsp', factor: 14.78676478125 },
        { id: 'floz', label: 'Fluid Ounce (US)', symbol: 'fl oz', factor: 29.5735295625 },
        { id: 'cup', label: 'Cup (US)', symbol: 'cup', factor: 236.5882365 },
        { id: 'mcup', label: 'Cup (Metric 250mL)', symbol: 'metric cup', factor: 250 },
        { id: 'L', label: 'Liter', symbol: 'L', factor: 1000 }
      ],
      pairs: [
        ['cup', 'mL', 'Cups to Milliliters Converter', 'cups-to-ml'],
        ['tbsp', 'tsp', 'Tablespoons to Teaspoons Converter', 'tbsp-to-tsp']
      ]
    },
    {
      id: 'oven-temperature-converter',
      name: 'Oven Temperature & Gas Mark Converter',
      slug: 'oven-temperature-converter',
      dimension: 'oven temp',
      mode: 'affine',
      defaultFrom: 'F',
      defaultTo: 'C',
      defaultValue: 350,
      defaultPrecision: 1,
      icon: 'Thermometer',
      description: 'Convert baking oven temperatures between Celsius (°C), Fahrenheit (°F), Fan Oven (°C), and UK Gas Mark.',
      tags: ['oven', 'baking', 'gas mark', 'celsius', 'fahrenheit'],
      aliases: ['gas mark to celsius', 'oven 350f to c'],
      units: [
        { id: 'C', label: 'Oven Celsius', symbol: '°C', toBaseOffset: 0, scaleNum: 1, scaleDen: 1 },
        { id: 'F', label: 'Oven Fahrenheit', symbol: '°F', toBaseOffset: 32, scaleNum: 5, scaleDen: 9 },
        { id: 'fan', label: 'Fan / Convection °C', symbol: '°C Fan', toBaseOffset: -20, scaleNum: 1, scaleDen: 1 },
        { id: 'gas', label: 'Gas Mark (approx)', symbol: 'Gas Mark', toBaseOffset: -9, scaleNum: 14, scaleDen: 1 }
      ],
      pairs: []
    },
    {
      id: 'shoe-size-converter',
      name: 'International Shoe Size Converter',
      slug: 'shoe-size-converter',
      dimension: 'shoe size',
      mode: 'affine',
      defaultFrom: 'us_men',
      defaultTo: 'eu',
      defaultValue: 9,
      defaultPrecision: 1,
      icon: 'Ruler',
      description: 'Convert adult shoe sizes across US Men, US Women, UK, EU, and foot length in centimeters (CM).',
      tags: ['shoe size', 'us to eu', 'uk shoe size', 'footwear', 'cm'],
      aliases: ['us to uk shoe size', 'eu to us shoe size'],
      units: [
        { id: 'cm', label: 'Foot Length (CM)', symbol: 'cm', toBaseOffset: 0, scaleNum: 1, scaleDen: 1 },
        { id: 'us_men', label: 'US Men', symbol: 'US M', toBaseOffset: -18, scaleNum: 5, scaleDen: 6 },
        { id: 'us_women', label: 'US Women', symbol: 'US W', toBaseOffset: -16.5, scaleNum: 5, scaleDen: 6 },
        { id: 'uk', label: 'UK Size', symbol: 'UK', toBaseOffset: -18.5, scaleNum: 5, scaleDen: 6 },
        { id: 'eu', label: 'EU Size', symbol: 'EU', toBaseOffset: 2, scaleNum: 2, scaleDen: 3 }
      ],
      pairs: [['us_men', 'uk', 'US to UK Shoe Size Converter', 'us-to-uk-shoe-size']]
    },
    {
      id: 'clothing-size-converter',
      name: 'Clothing & Chest Size Converter',
      slug: 'clothing-size-converter',
      dimension: 'clothing size',
      mode: 'linear',
      defaultFrom: 'in',
      defaultTo: 'cm',
      defaultValue: 40,
      defaultPrecision: 1,
      icon: 'Ruler',
      description: 'Convert garment chest, waist, and hip measurements between inches, centimeters, and EU suit size equivalents.',
      tags: ['clothing', 'chest', 'waist', 'tailoring', 'inches', 'cm'],
      aliases: ['waist inches to cm', 'shirt size converter'],
      units: [
        { id: 'cm', label: 'Centimeters', symbol: 'cm', factor: 1 },
        { id: 'in', label: 'Inches', symbol: 'in', factor: 2.54 },
        { id: 'eu_suit', label: 'EU Suit (approx)', symbol: 'EU', factor: 2 }
      ],
      pairs: []
    },
    {
      id: 'ring-size-converter',
      name: 'Ring Size & Diameter Converter',
      slug: 'ring-size-converter',
      dimension: 'ring size',
      mode: 'affine',
      defaultFrom: 'us',
      defaultTo: 'mm',
      defaultValue: 7,
      defaultPrecision: 2,
      icon: 'Ruler',
      description: 'Convert ring sizes between US Ring Size, inner diameter (mm), and inner circumference (mm).',
      tags: ['ring size', 'jewelry', 'diameter', 'circumference', 'mm'],
      aliases: ['ring mm to us size', 'us ring size to mm'],
      units: [
        { id: 'mm', label: 'Inner Diameter', symbol: 'mm', toBaseOffset: 0, scaleNum: 1, scaleDen: 1 },
        { id: 'circ', label: 'Inner Circumference', symbol: 'mm circ', toBaseOffset: 0, scaleNum: 1, scaleDen: Math.PI },
        { id: 'us', label: 'US Ring Size', symbol: 'US', toBaseOffset: -14.2, scaleNum: 0.8128, scaleDen: 1 }
      ],
      pairs: []
    },
    {
      id: 'paper-size-area-converter',
      name: 'Paper Size Area Converter (A4, Letter, Legal)',
      slug: 'paper-size-area-converter',
      dimension: 'paper area',
      mode: 'linear',
      defaultFrom: 'A4',
      defaultTo: 'Letter',
      defaultValue: 1,
      defaultPrecision: 4,
      icon: 'FileText',
      description: 'Compare standard ISO A0–A5, US Letter, and US Legal sheet areas and square centimeters.',
      tags: ['paper size', 'a4', 'a3', 'letter', 'legal', 'print'],
      aliases: ['a4 to a5', 'a4 to letter'],
      units: [
        { id: 'cm2', label: 'Square cm', symbol: 'cm²', factor: 1 },
        { id: 'A4', label: 'ISO A4 Sheet', symbol: 'A4', factor: 623.7 },
        { id: 'A3', label: 'ISO A3 Sheet', symbol: 'A3', factor: 1247.4 },
        { id: 'A5', label: 'ISO A5 Sheet', symbol: 'A5', factor: 310.8 },
        { id: 'Letter', label: 'US Letter', symbol: 'Letter', factor: 603.2246 },
        { id: 'Legal', label: 'US Legal', symbol: 'Legal', factor: 766.45 }
      ],
      pairs: []
    },
    {
      id: 'screen-ppi-density-converter',
      name: 'Screen PPI & Print DPI Converter',
      slug: 'screen-ppi-density-converter',
      dimension: 'pixel density',
      mode: 'linear',
      defaultFrom: 'ppi',
      defaultTo: 'ppcm',
      defaultValue: 300,
      defaultPrecision: 3,
      icon: 'Maximize2',
      description: 'Convert display and print resolution density between PPI/DPI, pixels per cm, and pixels per mm.',
      tags: ['ppi', 'dpi', 'resolution', 'print', 'display'],
      aliases: ['dpi to dpcm', 'ppi converter'],
      units: [
        { id: 'ppi', label: 'Pixels / Inch (PPI/DPI)', symbol: 'ppi', factor: 1 },
        { id: 'ppcm', label: 'Pixels / cm (DPCM)', symbol: 'ppcm', factor: 2.54 },
        { id: 'ppmm', label: 'Pixels / mm', symbol: 'ppmm', factor: 25.4 }
      ],
      pairs: []
    },
    {
      id: 'css-unit-converter',
      name: 'CSS Units Converter (px / rem / em / pt)',
      slug: 'css-unit-converter',
      dimension: 'css length',
      mode: 'linear',
      defaultFrom: 'px',
      defaultTo: 'rem',
      defaultValue: 24,
      defaultPrecision: 4,
      icon: 'Code2',
      description: 'Convert web typography and layout units across px, rem, em (16px root), pt, in, cm, and mm.',
      tags: ['css', 'px', 'rem', 'em', 'pt', 'web design'],
      aliases: ['px to rem', 'rem to px', 'px to pt'],
      units: [
        { id: 'px', label: 'Pixels (px)', symbol: 'px', factor: 1 },
        { id: 'rem', label: 'Root EM (16px base)', symbol: 'rem', factor: 16 },
        { id: 'em', label: 'EM (16px parent)', symbol: 'em', factor: 16 },
        { id: 'pt', label: 'Points (pt)', symbol: 'pt', factor: 96 / 72 },
        { id: 'in', label: 'CSS Inch', symbol: 'in', factor: 96 },
        { id: 'cm', label: 'CSS Centimeter', symbol: 'cm', factor: 96 / 2.54 }
      ],
      pairs: [
        ['px', 'rem', 'PX to REM Converter', 'px-to-rem'],
        ['rem', 'px', 'REM to PX Converter', 'rem-to-px'],
        ['px', 'pt', 'PX to PT Converter', 'px-to-pt'],
        ['pt', 'px', 'PT to PX Converter', 'pt-to-px']
      ]
    },
    {
      id: 'number-base-converter',
      name: 'Number Base Converter (Bin / Oct / Dec / Hex)',
      slug: 'number-base-converter',
      dimension: 'number base',
      mode: 'number-base',
      defaultFrom: 'dec',
      defaultTo: 'hex',
      defaultValue: '255',
      defaultPrecision: 0,
      icon: 'Binary',
      popular: false,
      description: 'Convert integers across Decimal (Base 10), Binary (Base 2), Octal (Base 8), and Hexadecimal (Base 16).',
      tags: ['binary', 'hex', 'octal', 'decimal', 'radix', 'number base'],
      aliases: ['dec to hex', 'binary to decimal', 'hex converter'],
      units: [
        { id: 'dec', label: 'Decimal (Base 10)', symbol: 'DEC', radix: 10 },
        { id: 'bin', label: 'Binary (Base 2)', symbol: 'BIN', radix: 2 },
        { id: 'oct', label: 'Octal (Base 8)', symbol: 'OCT', radix: 8 },
        { id: 'hex', label: 'Hexadecimal (Base 16)', symbol: 'HEX', radix: 16 }
      ],
      pairs: [
        ['dec', 'bin', 'Decimal to Binary Converter', 'decimal-to-binary'],
        ['bin', 'dec', 'Binary to Decimal Converter', 'binary-to-decimal'],
        ['dec', 'hex', 'Decimal to Hexadecimal Converter', 'decimal-to-hex'],
        ['hex', 'dec', 'Hexadecimal to Decimal Converter', 'hex-to-decimal'],
        ['dec', 'oct', 'Decimal to Octal Converter', 'decimal-to-octal'],
        ['bin', 'hex', 'Binary to Hexadecimal Converter', 'binary-to-hex']
      ]
    },
    {
      id: 'roman-numeral-converter',
      name: 'Roman Numeral Converter',
      slug: 'roman-numeral-converter',
      dimension: 'roman numerals',
      mode: 'roman',
      defaultFrom: 'dec',
      defaultTo: 'roman',
      defaultValue: '2026',
      defaultPrecision: 0,
      icon: 'Hash',
      description: 'Convert numbers (1–3999) to and from classical Roman numerals (I, V, X, L, C, D, M).',
      tags: ['roman numerals', 'decimal to roman', 'numbers', 'history'],
      aliases: ['number to roman', 'roman to number'],
      units: [
        { id: 'dec', label: 'Decimal Number', symbol: '123' },
        { id: 'roman', label: 'Roman Numeral', symbol: 'XIV' }
      ],
      pairs: [
        ['dec', 'roman', 'Decimal to Roman Numerals', 'decimal-to-roman'],
        ['roman', 'dec', 'Roman Numerals to Decimal', 'roman-to-decimal']
      ]
    },
    {
      id: 'astronomical-distance-converter',
      name: 'Astronomical Distance Converter (AU / ly / pc)',
      slug: 'astronomical-distance-converter',
      dimension: 'astronomy',
      mode: 'linear',
      defaultFrom: 'ly',
      defaultTo: 'AU',
      defaultValue: 1,
      defaultPrecision: 4,
      icon: 'Sparkles',
      description: 'Convert cosmic distances across Light Years (ly), Astronomical Units (AU), Parsecs (pc), and Kilometers.',
      tags: ['astronomy', 'light year', 'parsec', 'au', 'space'],
      aliases: ['light year to km', 'parsec to light year'],
      units: [
        { id: 'km', label: 'Kilometer', symbol: 'km', factor: 1 },
        { id: 'AU', label: 'Astronomical Unit', symbol: 'AU', factor: 149597870.7 },
        { id: 'ly', label: 'Light Year', symbol: 'ly', factor: 9460730472580.8 },
        { id: 'pc', label: 'Parsec', symbol: 'pc', factor: 30856775814913.67 }
      ],
      pairs: [
        ['ly', 'km', 'Light Years to Kilometers', 'light-years-to-km'],
        ['pc', 'ly', 'Parsecs to Light Years', 'parsecs-to-light-years']
      ]
    },
    {
      id: 'wind-beaufort-speed-converter',
      name: 'Wind & Maritime Speed Converter',
      slug: 'wind-beaufort-speed-converter',
      dimension: 'wind speed',
      mode: 'linear',
      defaultFrom: 'kn',
      defaultTo: 'kmh',
      defaultValue: 25,
      defaultPrecision: 2,
      icon: 'ArrowLeftRight',
      description: 'Convert marine and weather wind speeds across Knots, km/h, mph, and m/s.',
      tags: ['wind', 'weather', 'knots', 'sailing', 'aviation'],
      aliases: ['wind speed converter', 'knots to m/s'],
      units: [
        { id: 'ms', label: 'Meters / sec', symbol: 'm/s', factor: 1 },
        { id: 'kn', label: 'Knots', symbol: 'kn', factor: 0.5144444444 },
        { id: 'kmh', label: 'km / hour', symbol: 'km/h', factor: 0.2777777778 },
        { id: 'mph', label: 'Miles / hour', symbol: 'mph', factor: 0.44704 }
      ],
      pairs: []
    },
    {
      id: 'media-bitrate-storage-converter',
      name: 'Audio & Video Bitrate Converter',
      slug: 'media-bitrate-storage-converter',
      dimension: 'bitrate',
      mode: 'linear',
      defaultFrom: 'kbps',
      defaultTo: 'MBmin',
      defaultValue: 320,
      defaultPrecision: 3,
      icon: 'HardDrive',
      description: 'Convert streaming bitrates (kbps, Mbps) to file storage consumption per minute (MB/min) or hour (GB/hr).',
      tags: ['bitrate', 'video', 'audio', 'streaming', 'kbps', 'mbps'],
      aliases: ['bitrate to file size', 'kbps to mb/min'],
      units: [
        { id: 'bps', label: 'Bits / second', symbol: 'bps', factor: 1 },
        { id: 'kbps', label: 'Kilobits / second', symbol: 'kbps', factor: 1000 },
        { id: 'Mbps', label: 'Megabits / second', symbol: 'Mbps', factor: 1000000 },
        { id: 'MBmin', label: 'Megabytes / minute', symbol: 'MB/min', factor: (8 * 1000000) / 60 },
        { id: 'GBhr', label: 'Gigabytes / hour', symbol: 'GB/hr', factor: (8 * 1000000000) / 3600 }
      ],
      pairs: [['Mbps', 'GBhr', 'Mbps to GB/hour Video Size', 'mbps-to-gb-per-hour']]
    },
    {
      id: 'sound-pressure-converter',
      name: 'Sound Pressure Converter (Pa / µPa / bar)',
      slug: 'sound-pressure-converter',
      dimension: 'acoustic pressure',
      mode: 'linear',
      defaultFrom: 'Pa',
      defaultTo: 'uPa',
      defaultValue: 1,
      defaultPrecision: 2,
      icon: 'ArrowLeftRight',
      description: 'Convert acoustic sound pressure values across Pascal (Pa), mPa, µPa, and µbar.',
      tags: ['sound', 'acoustics', 'pascal', 'micropascal', 'audio'],
      aliases: ['pa to micropascal', 'acoustic pressure converter'],
      units: [
        { id: 'Pa', label: 'Pascal', symbol: 'Pa', factor: 1 },
        { id: 'mPa', label: 'Millipascal', symbol: 'mPa', factor: 0.001 },
        { id: 'uPa', label: 'Micropascal', symbol: 'µPa', factor: 0.000001 },
        { id: 'ubar', label: 'Microbar', symbol: 'µbar', factor: 0.1 }
      ],
      pairs: []
    },
    {
      id: 'typography-print-unit-converter',
      name: 'Typography & Print Unit Converter (pt / pica / twip)',
      slug: 'typography-print-unit-converter',
      dimension: 'typography',
      mode: 'linear',
      defaultFrom: 'pt',
      defaultTo: 'mm',
      defaultValue: 12,
      defaultPrecision: 4,
      icon: 'Type',
      description: 'Convert desktop publishing and print units across Points (pt), Picas (pc), Twips, Millimeters, and Inches.',
      tags: ['typography', 'print', 'point', 'pica', 'twip'],
      aliases: ['pt to mm', 'pica to pt'],
      units: [
        { id: 'pt', label: 'Point (DTP)', symbol: 'pt', factor: 1 },
        { id: 'pc', label: 'Pica', symbol: 'pc', factor: 12 },
        { id: 'twip', label: 'Twip', symbol: 'twip', factor: 0.05 },
        { id: 'in', label: 'Inch', symbol: 'in', factor: 72 },
        { id: 'mm', label: 'Millimeter', symbol: 'mm', factor: 72 / 25.4 }
      ],
      pairs: [['pt', 'mm', 'Points to Millimeters Converter', 'pt-to-mm']]
    }
  ];

  const tools = [];
  for (const fam of families) {
    tools.push(
      makeTool({
        id: fam.id,
        name: fam.name,
        slug: fam.slug,
        category: 'converters',
        engine: 'conversion',
        description: fam.description,
        tags: fam.tags,
        aliases: fam.aliases,
        icon: fam.icon,
        popular: Boolean(fam.popular),
        config: {
          mode: fam.mode,
          dimension: fam.dimension,
          defaultFrom: fam.defaultFrom,
          defaultTo: fam.defaultTo,
          defaultValue: fam.defaultValue,
          defaultPrecision: fam.defaultPrecision,
          units: fam.units
        }
      })
    );

    for (const [fromId, toId, pairTitle, pairSlug] of fam.pairs) {
      const fromU = fam.units.find((u) => u.id === fromId);
      const toU = fam.units.find((u) => u.id === toId);
      const pairDefaultVal =
        fromId === 'bin'
          ? '101010'
          : fromId === 'hex'
            ? 'FF'
            : fromId === 'oct'
              ? '377'
              : fromId === 'roman'
                ? 'MMXXVI'
                : fam.defaultValue;
      tools.push(
        makeTool({
          id: pairSlug,
          name: pairTitle,
          slug: pairSlug,
          category: 'converters',
          engine: 'conversion',
          description: `Convert ${fromU.label} (${fromU.symbol}) to ${toU.label} (${toU.symbol}) directly in your browser with full ${fam.dimension} comparison table.`,
          tags: [...new Set([fromId.toLowerCase(), toId.toLowerCase(), fam.dimension, 'converter'])],
          aliases: [`${fromU.symbol} to ${toU.symbol}`, `${fromU.label} to ${toU.label}`],
          icon: fam.icon,
          popular: false,
          config: {
            mode: fam.mode,
            dimension: fam.dimension,
            defaultFrom: fromId,
            defaultTo: toId,
            defaultValue: pairDefaultVal,
            defaultPrecision: fam.defaultPrecision,
            units: fam.units
          }
        })
      );
    }
  }

  return tools;
}

/* -------------------------------------------------------------------------- */
/* 2. CALCULATORS (110+ tools)                                                */
/* -------------------------------------------------------------------------- */
function customCalc({
  id,
  name,
  slug,
  description,
  tags,
  aliases,
  icon = 'Calculator',
  popular = false,
  fields,
  customExpression,
  customTitle,
  customUnit = '',
  customPrefix = '',
  customDecimals = 2,
  secondaryExpressions = []
}) {
  return makeTool({
    id,
    name,
    slug,
    category: 'calculators',
    engine: 'formula',
    description,
    tags,
    aliases,
    icon,
    popular,
    config: {
      formula: 'custom',
      fields,
      customExpression,
      customTitle,
      customUnit,
      customPrefix,
      customDecimals,
      secondaryExpressions
    }
  });
}

function buildCalculators() {
  const tools = [];

  // --- Phase 2 core 5 calculators (exact IDs & slugs preserved) ---
  tools.push(
    makeTool({
      id: 'emi-calculator',
      name: 'EMI Calculator',
      slug: 'emi-calculator',
      category: 'calculators',
      engine: 'formula',
      description: 'Calculate monthly loan EMI, total interest payable, principal vs. interest visual split, and yearly amortization schedule.',
      tags: ['emi', 'loan', 'mortgage', 'interest', 'finance', 'amortization', 'monthly payment'],
      aliases: ['loan calculator', 'mortgage payment', 'monthly installment', 'home loan emi'],
      icon: 'Calculator',
      popular: true,
      config: {
        formula: 'emi',
        currencySymbol: '₹',
        fields: [
          { id: 'principal', label: 'Loan Principal', type: 'number', defaultValue: 1000000, min: 1000, max: 1000000000, step: 10000, prefix: '₹' },
          { id: 'annualRate', label: 'Annual Interest Rate', type: 'number', defaultValue: 8.5, min: 0, max: 50, step: 0.1, suffix: '%' },
          { id: 'tenure', label: 'Loan Tenure', type: 'number', defaultValue: 20, min: 1, max: 480, step: 1 },
          { id: 'tenureUnit', label: 'Tenure Unit', type: 'toggle', defaultValue: 'years', options: [{ label: 'Years', value: 'years' }, { label: 'Months', value: 'months' }] }
        ]
      }
    }),
    makeTool({
      id: 'sip-calculator',
      name: 'SIP Calculator',
      slug: 'sip-calculator',
      category: 'calculators',
      engine: 'formula',
      description: 'Project Systematic Investment Plan (SIP) mutual fund wealth, total invested amount, estimated returns, and yearly growth.',
      tags: ['sip', 'mutual fund', 'investment', 'wealth', 'returns', 'finance'],
      aliases: ['mutual fund calculator', 'systematic investment plan', 'sip return', 'wealth projection'],
      icon: 'TrendingUp',
      popular: true,
      config: {
        formula: 'sip',
        currencySymbol: '₹',
        fields: [
          { id: 'monthlyInvestment', label: 'Monthly SIP Investment', type: 'number', defaultValue: 10000, min: 100, max: 10000000, step: 500, prefix: '₹' },
          { id: 'annualReturn', label: 'Expected Annual Return', type: 'number', defaultValue: 12, min: 0, max: 50, step: 0.5, suffix: '%' },
          { id: 'tenureYears', label: 'Investment Duration', type: 'number', defaultValue: 10, min: 1, max: 50, step: 1, suffix: 'yrs' }
        ]
      }
    }),
    makeTool({
      id: 'compound-interest-calculator',
      name: 'Compound Interest Calculator',
      slug: 'compound-interest-calculator',
      category: 'calculators',
      engine: 'formula',
      description: 'Compute compound interest maturity value, effective annual yield, and period breakdown across compounding frequencies.',
      tags: ['compound interest', 'interest', 'savings', 'fd', 'yield', 'finance'],
      aliases: ['ci calculator', 'fd calculator', 'compounding calculator', 'interest growth'],
      icon: 'Percent',
      popular: false,
      config: {
        formula: 'compound-interest',
        currencySymbol: '₹',
        fields: [
          { id: 'principal', label: 'Principal Amount', type: 'number', defaultValue: 10000, min: 1, max: 1000000000, step: 500, prefix: '₹' },
          { id: 'annualRate', label: 'Annual Interest Rate', type: 'number', defaultValue: 10, min: 0, max: 100, step: 0.25, suffix: '%' },
          { id: 'timeYears', label: 'Time Period', type: 'number', defaultValue: 2, min: 0.25, max: 60, step: 0.5, suffix: 'yrs' },
          {
            id: 'frequency',
            label: 'Compounding Frequency',
            type: 'select',
            defaultValue: '1',
            options: [
              { label: 'Annually (1× / year)', value: '1' },
              { label: 'Half-Yearly (2× / year)', value: '2' },
              { label: 'Quarterly (4× / year)', value: '4' },
              { label: 'Monthly (12× / year)', value: '12' }
            ]
          }
        ]
      }
    }),
    makeTool({
      id: 'gst-calculator',
      name: 'GST Calculator',
      slug: 'gst-calculator',
      category: 'calculators',
      engine: 'formula',
      description: 'Add or remove GST (5%, 12%, 18%, 28%) with instant Net Amount, GST Amount, CGST/SGST split, and Gross Total.',
      tags: ['gst', 'tax', 'cgst', 'sgst', 'invoice', 'india', 'finance'],
      aliases: ['tax calculator', 'reverse gst', 'cgst sgst', 'gst inclusive', 'gst exclusive'],
      icon: 'Receipt',
      popular: true,
      config: {
        formula: 'gst',
        currencySymbol: '₹',
        fields: [
          { id: 'amount', label: 'Amount', type: 'number', defaultValue: 1000, min: 0, max: 1000000000, step: 100, prefix: '₹' },
          {
            id: 'gstRate',
            label: 'GST Slab Rate',
            type: 'select',
            defaultValue: '18',
            options: [
              { label: '5% GST (2.5% + 2.5%)', value: '5' },
              { label: '12% GST (6% + 6%)', value: '12' },
              { label: '18% GST (9% + 9%)', value: '18' },
              { label: '28% GST (14% + 14%)', value: '28' }
            ]
          },
          {
            id: 'mode',
            label: 'Calculation Mode',
            type: 'toggle',
            defaultValue: 'add',
            options: [
              { label: 'Add GST (+)', value: 'add' },
              { label: 'Remove GST (-)', value: 'remove' }
            ]
          }
        ]
      }
    }),
    makeTool({
      id: 'bmi-calculator',
      name: 'BMI & Body Composition Calculator',
      slug: 'bmi-calculator',
      category: 'calculators',
      engine: 'formula',
      description: 'Compute Body Mass Index (BMI), WHO classification, healthy weight range, BMI Prime, and Ponderal Index.',
      tags: ['bmi', 'health', 'fitness', 'weight', 'height', 'body mass index'],
      aliases: ['body mass index', 'ideal weight', 'healthy weight', 'bmi check'],
      icon: 'HeartPulse',
      popular: false,
      config: {
        formula: 'bmi',
        fields: [
          { id: 'weightKg', label: 'Weight', type: 'number', defaultValue: 70, min: 10, max: 400, step: 0.5, suffix: 'kg' },
          { id: 'heightCm', label: 'Height', type: 'number', defaultValue: 175, min: 50, max: 260, step: 0.5, suffix: 'cm' }
        ]
      }
    })
  );

  // --- EMI Presets ---
  const emiPresets = [
    ['Home Loan EMI Calculator', 'home-loan-emi-calculator', 5000000, 8.5, 20, '₹'],
    ['Car Loan EMI Calculator', 'car-loan-emi-calculator', 800000, 9.2, 5, '₹'],
    ['Personal Loan EMI Calculator', 'personal-loan-emi-calculator', 300000, 12.5, 3, '₹'],
    ['Education Loan EMI Calculator', 'education-loan-emi-calculator', 1500000, 9.5, 10, '₹'],
    ['Two-Wheeler / Bike Loan EMI Calculator', 'bike-loan-emi-calculator', 120000, 11.5, 3, '₹'],
    ['Gold Loan EMI Calculator', 'gold-loan-emi-calculator', 250000, 9.0, 2, '₹'],
    ['Business Loan EMI Calculator', 'business-loan-emi-calculator', 2000000, 14.0, 5, '₹'],
    ['USD Mortgage Payment Calculator', 'mortgage-emi-calculator', 400000, 6.5, 30, '$'],
    ['15-Year Mortgage EMI Calculator', '15-year-mortgage-emi', 350000, 6.0, 15, '$'],
    ['30-Year Mortgage EMI Calculator', '30-year-mortgage-emi', 450000, 6.75, 30, '$']
  ];
  for (const [name, slug, principal, rate, years, curr] of emiPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'calculators',
        engine: 'formula',
        description: `Calculate monthly ${name.replace(' Calculator', '')}, total interest payable, and full yearly amortization schedule.`,
        tags: ['emi', 'loan', 'mortgage', 'finance', 'interest'],
        aliases: [name.toLowerCase()],
        icon: 'Calculator',
        config: {
          formula: 'emi',
          currencySymbol: curr,
          fields: [
            { id: 'principal', label: 'Loan Amount', type: 'number', defaultValue: principal, min: 1000, max: 1000000000, step: 10000, prefix: curr },
            { id: 'annualRate', label: 'Annual Interest Rate', type: 'number', defaultValue: rate, min: 0, max: 50, step: 0.1, suffix: '%' },
            { id: 'tenure', label: 'Loan Tenure', type: 'number', defaultValue: years, min: 1, max: 480, step: 1 },
            { id: 'tenureUnit', label: 'Tenure Unit', type: 'toggle', defaultValue: 'years', options: [{ label: 'Years', value: 'years' }, { label: 'Months', value: 'months' }] }
          ]
        }
      })
    );
  }

  // --- SIP & Compound Presets ---
  const sipPresets = [
    ['Mutual Fund Wealth SIP Calculator', 'mutual-fund-sip-calculator', 15000, 12, 15, '₹'],
    ['ELSS Tax Saver SIP Calculator', 'elss-sip-calculator', 12500, 12, 10, '₹'],
    ['Crorepati Target SIP Planner', 'crorepati-sip-calculator', 25000, 12, 15, '₹'],
    ['USD Monthly Investment Calculator', 'usd-sip-calculator', 500, 10, 20, '$']
  ];
  for (const [name, slug, amt, ret, yrs, curr] of sipPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'calculators',
        engine: 'formula',
        description: `Estimate future corpus, invested capital, and yearly returns for ${name.replace(' Calculator', '')}.`,
        tags: ['sip', 'investment', 'mutual fund', 'wealth', 'returns'],
        aliases: [name.toLowerCase()],
        icon: 'TrendingUp',
        config: {
          formula: 'sip',
          currencySymbol: curr,
          fields: [
            { id: 'monthlyInvestment', label: 'Monthly Investment', type: 'number', defaultValue: amt, min: 100, max: 10000000, step: 500, prefix: curr },
            { id: 'annualReturn', label: 'Expected Annual Return', type: 'number', defaultValue: ret, min: 0, max: 50, step: 0.5, suffix: '%' },
            { id: 'tenureYears', label: 'Duration', type: 'number', defaultValue: yrs, min: 1, max: 50, step: 1, suffix: 'yrs' }
          ]
        }
      })
    );
  }

  const compoundPresets = [
    ['Fixed Deposit (FD) Quarterly Compounding Calculator', 'fd-calculator', 100000, 7.1, 5, '4', '₹'],
    ['Lumpsum Mutual Fund Calculator', 'lumpsum-calculator', 250000, 12, 10, '1', '₹'],
    ['Daily Compounding Yield Calculator', 'monthly-compounding-calculator', 50000, 8, 5, '12', '₹'],
    ['Half-Yearly Compound Interest Calculator', 'half-yearly-compound-interest', 100000, 7.5, 3, '2', '₹']
  ];
  for (const [name, slug, p, r, t, freq, curr] of compoundPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'calculators',
        engine: 'formula',
        description: `Project maturity value and accrued compound interest for ${name.replace(' Calculator', '')}.`,
        tags: ['fd', 'lumpsum', 'compound interest', 'savings', 'finance'],
        aliases: [name.toLowerCase()],
        icon: 'Percent',
        config: {
          formula: 'compound-interest',
          currencySymbol: curr,
          fields: [
            { id: 'principal', label: 'Principal', type: 'number', defaultValue: p, min: 1, max: 1000000000, step: 1000, prefix: curr },
            { id: 'annualRate', label: 'Annual Rate', type: 'number', defaultValue: r, min: 0, max: 50, step: 0.1, suffix: '%' },
            { id: 'timeYears', label: 'Years', type: 'number', defaultValue: t, min: 0.25, max: 50, step: 0.5, suffix: 'yrs' },
            { id: 'frequency', label: 'Compounding', type: 'select', defaultValue: freq, options: [{ label: 'Annually', value: '1' }, { label: 'Half-Yearly', value: '2' }, { label: 'Quarterly', value: '4' }, { label: 'Monthly', value: '12' }] }
          ]
        }
      })
    );
  }

  // --- GST Presets ---
  for (const rate of ['5', '12', '18', '28']) {
    tools.push(
      makeTool({
        id: `gst-${rate}-percent-calculator`,
        name: `GST ${rate}% Calculator (Add / Remove)`,
        slug: `gst-${rate}-percent-calculator`,
        category: 'calculators',
        engine: 'formula',
        description: `Instantly add or extract ${rate}% GST with CGST (${Number(rate) / 2}%) and SGST (${Number(rate) / 2}%) split.`,
        tags: ['gst', `${rate}%`, 'tax', 'cgst', 'sgst'],
        aliases: [`${rate}% gst calculator`],
        icon: 'Receipt',
        config: {
          formula: 'gst',
          currencySymbol: '₹',
          fields: [
            { id: 'amount', label: 'Amount', type: 'number', defaultValue: 1000, min: 0, max: 1000000000, step: 100, prefix: '₹' },
            { id: 'gstRate', label: 'GST Slab', type: 'select', defaultValue: rate, options: [{ label: '5% GST', value: '5' }, { label: '12% GST', value: '12' }, { label: '18% GST', value: '18' }, { label: '28% GST', value: '28' }] },
            { id: 'mode', label: 'Mode', type: 'toggle', defaultValue: 'add', options: [{ label: 'Add GST (+)', value: 'add' }, { label: 'Remove GST (-)', value: 'remove' }] }
          ]
        }
      })
    );
  }

  // --- Custom Formula Calculators (Finance, Health, Math, Engineering) ---
  const customCalcs = [
    // Finance
    {
      id: 'simple-interest-calculator',
      name: 'Simple Interest Calculator',
      description: 'Compute simple interest and total maturity value from principal, annual rate, and time in years.',
      tags: ['simple interest', 'interest', 'finance', 'loan'],
      aliases: ['si calculator', 'ptr/100'],
      icon: 'Percent',
      fields: [
        { id: 'p', label: 'Principal', type: 'number', defaultValue: 10000, min: 0, step: 500, prefix: '₹' },
        { id: 'r', label: 'Annual Rate', type: 'number', defaultValue: 8, min: 0, step: 0.25, suffix: '%' },
        { id: 't', label: 'Time', type: 'number', defaultValue: 3, min: 0, step: 0.5, suffix: 'yrs' }
      ],
      customTitle: 'Simple Interest',
      customPrefix: '₹',
      customExpression: '(p * r * t) / 100',
      secondaryExpressions: [
        { id: 'total', label: 'Total Amount', expression: 'p + (p * r * t) / 100', prefix: '₹' }
      ]
    },
    {
      id: 'cagr-calculator',
      name: 'CAGR (Compound Annual Growth Rate) Calculator',
      description: 'Calculate Compound Annual Growth Rate (CAGR %) between initial and ending investment values.',
      tags: ['cagr', 'growth rate', 'investment', 'returns', 'finance'],
      aliases: ['annualized return', 'cagr formula'],
      icon: 'TrendingUp',
      fields: [
        { id: 'begin', label: 'Initial Value', type: 'number', defaultValue: 100000, min: 1, step: 5000, prefix: '₹' },
        { id: 'end', label: 'Ending Value', type: 'number', defaultValue: 250000, min: 1, step: 5000, prefix: '₹' },
        { id: 'years', label: 'Duration', type: 'number', defaultValue: 5, min: 0.5, step: 0.5, suffix: 'yrs' }
      ],
      customTitle: 'CAGR',
      customUnit: '%',
      customExpression: '(pow(end / begin, 1 / years) - 1) * 100',
      secondaryExpressions: [
        { id: 'absGain', label: 'Absolute Return', expression: '((end - begin) / begin) * 100', unit: '%' },
        { id: 'netProfit', label: 'Net Gain', expression: 'end - begin', prefix: '₹' }
      ]
    },
    {
      id: 'roi-calculator',
      name: 'ROI (Return on Investment) Calculator',
      description: 'Measure Return on Investment percentage and net profit from cost and final value.',
      tags: ['roi', 'return on investment', 'profit', 'business'],
      aliases: ['investment return', 'roi percentage'],
      icon: 'TrendingUp',
      fields: [
        { id: 'invested', label: 'Amount Invested', type: 'number', defaultValue: 50000, min: 1, prefix: '₹' },
        { id: 'returned', label: 'Amount Returned', type: 'number', defaultValue: 72000, min: 0, prefix: '₹' }
      ],
      customTitle: 'Return on Investment (ROI)',
      customUnit: '%',
      customExpression: '((returned - invested) / invested) * 100',
      secondaryExpressions: [{ id: 'profit', label: 'Net Profit', expression: 'returned - invested', prefix: '₹' }]
    },
    {
      id: 'rule-of-72-calculator',
      name: 'Rule of 72 (Doubling Time) Calculator',
      description: 'Estimate how many years it takes to double an investment at a given annual return rate.',
      tags: ['rule of 72', 'doubling time', 'finance', 'investing'],
      aliases: ['investment doubling time', '72 rule'],
      icon: 'TrendingUp',
      fields: [{ id: 'rate', label: 'Annual Return Rate', type: 'number', defaultValue: 12, min: 0.1, max: 100, step: 0.5, suffix: '%' }],
      customTitle: 'Years to Double (Rule of 72)',
      customUnit: 'years',
      customExpression: '72 / rate',
      secondaryExpressions: [{ id: 'exact', label: 'Exact Log Formula', expression: 'ln(2) / ln(1 + rate / 100)', unit: 'years' }]
    },
    {
      id: 'rd-calculator',
      name: 'Recurring Deposit (RD) Calculator',
      description: 'Estimate Recurring Deposit maturity amount and interest earned with quarterly compounding.',
      tags: ['rd', 'recurring deposit', 'savings', 'bank', 'india'],
      aliases: ['bank rd calculator', 'rd maturity'],
      icon: 'Calculator',
      fields: [
        { id: 'monthly', label: 'Monthly Deposit', type: 'number', defaultValue: 5000, min: 100, prefix: '₹' },
        { id: 'rate', label: 'Annual Rate', type: 'number', defaultValue: 7, min: 0, step: 0.1, suffix: '%' },
        { id: 'months', label: 'Tenure', type: 'number', defaultValue: 36, min: 3, suffix: 'months' }
      ],
      customTitle: 'Estimated RD Maturity',
      customPrefix: '₹',
      customExpression: '(monthly * months) + (monthly * months * (months + 1) / 24) * (rate / 100)',
      secondaryExpressions: [
        { id: 'dep', label: 'Total Deposited', expression: 'monthly * months', prefix: '₹' },
        { id: 'int', label: 'Total Interest', expression: '(monthly * months * (months + 1) / 24) * (rate / 100)', prefix: '₹' }
      ]
    },
    {
      id: 'ppf-calculator',
      name: 'PPF (Public Provident Fund) Calculator',
      description: 'Estimate long-term tax-free PPF corpus from yearly contribution and compounding tenure.',
      tags: ['ppf', 'provident fund', 'tax free', 'india', 'retirement'],
      aliases: ['ppf maturity calculator'],
      icon: 'TrendingUp',
      fields: [
        { id: 'yearly', label: 'Yearly Investment', type: 'number', defaultValue: 150000, min: 500, max: 150000, step: 5000, prefix: '₹' },
        { id: 'rate', label: 'PPF Interest Rate', type: 'number', defaultValue: 7.1, min: 1, max: 15, step: 0.1, suffix: '%' },
        { id: 'years', label: 'Duration', type: 'number', defaultValue: 15, min: 15, max: 50, step: 5, suffix: 'yrs' }
      ],
      customTitle: 'PPF Maturity Value',
      customPrefix: '₹',
      customExpression: 'yearly * ((pow(1 + rate/100, years) - 1) / (rate/100)) * (1 + rate/100)',
      secondaryExpressions: [
        { id: 'inv', label: 'Total Invested', expression: 'yearly * years', prefix: '₹' }
      ]
    },
    {
      id: 'epf-calculator',
      name: 'EPF Retirement Corpus Estimator',
      description: 'Project Employee Provident Fund savings from monthly combined contribution, current rate, and service years.',
      tags: ['epf', 'pf', 'retirement', 'salary', 'india'],
      aliases: ['provident fund calculator'],
      icon: 'TrendingUp',
      fields: [
        { id: 'monthly', label: 'Monthly Total PF (Emp + Empr)', type: 'number', defaultValue: 7200, min: 500, prefix: '₹' },
        { id: 'rate', label: 'EPF Rate', type: 'number', defaultValue: 8.25, min: 1, max: 15, step: 0.05, suffix: '%' },
        { id: 'years', label: 'Years Left', type: 'number', defaultValue: 25, min: 1, max: 45, suffix: 'yrs' }
      ],
      customTitle: 'Estimated EPF Corpus',
      customPrefix: '₹',
      customExpression: 'monthly * ((pow(1 + rate/1200, years*12) - 1) / (rate/1200)) * (1 + rate/1200)',
      secondaryExpressions: [{ id: 'contrib', label: 'Total Contributions', expression: 'monthly * years * 12', prefix: '₹' }]
    },
    {
      id: 'nps-calculator',
      name: 'NPS Pension Corpus Calculator',
      description: 'Project National Pension System wealth and 40% annuity allocation at retirement.',
      tags: ['nps', 'pension', 'retirement', 'india'],
      aliases: ['national pension scheme calculator'],
      icon: 'TrendingUp',
      fields: [
        { id: 'monthly', label: 'Monthly Contribution', type: 'number', defaultValue: 10000, min: 500, prefix: '₹' },
        { id: 'rate', label: 'Expected Return', type: 'number', defaultValue: 10, min: 1, max: 20, step: 0.5, suffix: '%' },
        { id: 'years', label: 'Years to 60', type: 'number', defaultValue: 25, min: 1, max: 42, suffix: 'yrs' }
      ],
      customTitle: 'Total NPS Corpus',
      customPrefix: '₹',
      customExpression: 'monthly * ((pow(1 + rate/1200, years*12) - 1) / (rate/1200)) * (1 + rate/1200)',
      secondaryExpressions: [
        { id: 'lump', label: '60% Lump Sum Withdrawal', expression: '0.6 * monthly * ((pow(1 + rate/1200, years*12) - 1) / (rate/1200)) * (1 + rate/1200)', prefix: '₹' },
        { id: 'annuity', label: '40% Annuity Corpus', expression: '0.4 * monthly * ((pow(1 + rate/1200, years*12) - 1) / (rate/1200)) * (1 + rate/1200)', prefix: '₹' }
      ]
    },
    {
      id: 'step-up-sip-calculator',
      name: 'Step-Up SIP Estimator',
      description: 'Approximate SIP corpus with an annual step-up percentage boost.',
      tags: ['step up sip', 'sip', 'mutual fund', 'growth'],
      aliases: ['top up sip calculator'],
      icon: 'TrendingUp',
      fields: [
        { id: 'monthly', label: 'Starting Monthly SIP', type: 'number', defaultValue: 10000, min: 500, prefix: '₹' },
        { id: 'stepPct', label: 'Annual Step-Up', type: 'number', defaultValue: 10, min: 0, max: 50, suffix: '%' },
        { id: 'rate', label: 'Expected Return', type: 'number', defaultValue: 12, min: 1, max: 35, suffix: '%' },
        { id: 'years', label: 'Tenure', type: 'number', defaultValue: 10, min: 1, max: 40, suffix: 'yrs' }
      ],
      customTitle: 'Projected Step-Up Corpus',
      customPrefix: '₹',
      customExpression: '(monthly * pow(1 + stepPct/200, years)) * ((pow(1 + rate/1200, years*12) - 1) / (rate/1200)) * (1 + rate/1200)'
    },
    {
      id: 'swp-sustainability-calculator',
      name: 'SWP (Systematic Withdrawal) Calculator',
      description: 'Estimate remaining corpus after regular monthly withdrawals and annual portfolio returns.',
      tags: ['swp', 'withdrawal', 'retirement', 'income'],
      aliases: ['systematic withdrawal plan'],
      icon: 'TrendingUp',
      fields: [
        { id: 'corpus', label: 'Starting Corpus', type: 'number', defaultValue: 5000000, min: 10000, prefix: '₹' },
        { id: 'withdrawal', label: 'Monthly Withdrawal', type: 'number', defaultValue: 35000, min: 500, prefix: '₹' },
        { id: 'rate', label: 'Annual Return', type: 'number', defaultValue: 8, min: 0.5, max: 25, step: 0.5, suffix: '%' },
        { id: 'years', label: 'Years', type: 'number', defaultValue: 10, min: 1, max: 40, suffix: 'yrs' }
      ],
      customTitle: 'Final Remaining Corpus',
      customPrefix: '₹',
      customExpression: 'max(0, corpus * pow(1 + rate/1200, years*12) - withdrawal * ((pow(1 + rate/1200, years*12) - 1) / (rate/1200)))',
      secondaryExpressions: [{ id: 'withdrawn', label: 'Total Withdrawn', expression: 'withdrawal * years * 12', prefix: '₹' }]
    },
    {
      id: 'inflation-calculator',
      name: 'Inflation Purchasing Power Calculator',
      description: 'Calculate future cost of today’s expenses adjusted for annual inflation.',
      tags: ['inflation', 'purchasing power', 'future cost', 'finance'],
      aliases: ['future value inflation', 'cpi calculator'],
      icon: 'TrendingUp',
      fields: [
        { id: 'amount', label: 'Current Cost', type: 'number', defaultValue: 100000, min: 1, prefix: '₹' },
        { id: 'inflation', label: 'Annual Inflation', type: 'number', defaultValue: 6, min: 0, max: 30, step: 0.5, suffix: '%' },
        { id: 'years', label: 'Years Ahead', type: 'number', defaultValue: 10, min: 1, max: 60, suffix: 'yrs' }
      ],
      customTitle: 'Future Inflation-Adjusted Cost',
      customPrefix: '₹',
      customExpression: 'amount * pow(1 + inflation / 100, years)',
      secondaryExpressions: [
        { id: 'purchasingPower', label: 'Purchasing Power Today Eq.', expression: 'amount / pow(1 + inflation / 100, years)', prefix: '₹' }
      ]
    },
    {
      id: 'retirement-corpus-calculator',
      name: 'FIRE / Retirement Corpus Calculator (25× Rule)',
      description: 'Calculate your Financial Independence (FIRE) target corpus from monthly expenses and withdrawal rate.',
      tags: ['fire', 'retirement', '4% rule', 'corpus', 'finance'],
      aliases: ['fire calculator', 'retirement savings target'],
      icon: 'TrendingUp',
      fields: [
        { id: 'monthlyExpense', label: 'Monthly Expenses', type: 'number', defaultValue: 60000, min: 1000, prefix: '₹' },
        { id: 'swr', label: 'Safe Withdrawal Rate', type: 'number', defaultValue: 4, min: 1, max: 10, step: 0.25, suffix: '%' }
      ],
      customTitle: 'Target Retirement Corpus',
      customPrefix: '₹',
      customExpression: '(monthlyExpense * 12) / (swr / 100)',
      secondaryExpressions: [{ id: 'annual', label: 'Annual Expenses', expression: 'monthlyExpense * 12', prefix: '₹' }]
    },
    {
      id: 'income-tax-india-new-regime',
      name: 'Income Tax Estimator (India New Regime)',
      description: 'Estimate annual tax liability with ₹75,000 standard deduction and New Regime progressive slabs.',
      tags: ['income tax', 'india', 'new regime', 'salary', 'tax'],
      aliases: ['tax calculator india', 'new tax regime'],
      icon: 'Receipt',
      fields: [
        { id: 'grossIncome', label: 'Annual Gross Salary', type: 'number', defaultValue: 1500000, min: 0, step: 25000, prefix: '₹' },
        { id: 'stdDed', label: 'Standard Deduction', type: 'number', defaultValue: 75000, min: 0, prefix: '₹' }
      ],
      customTitle: 'Estimated Tax (Incl. 4% Cess)',
      customPrefix: '₹',
      customExpression: '1.04 * (ifgte(max(0, grossIncome - stdDed), 1200001, max(0, min(max(0, grossIncome - stdDed), 800000) - 400000) * 0.05 + max(0, min(max(0, grossIncome - stdDed), 1200000) - 800000) * 0.10 + max(0, min(max(0, grossIncome - stdDed), 1600000) - 1200000) * 0.15 + max(0, min(max(0, grossIncome - stdDed), 2000000) - 1600000) * 0.20 + max(0, min(max(0, grossIncome - stdDed), 2400000) - 2000000) * 0.25 + max(0, max(0, grossIncome - stdDed) - 2400000) * 0.30, 0))',
      secondaryExpressions: [
        { id: 'taxable', label: 'Taxable Income', expression: 'max(0, grossIncome - stdDed)', prefix: '₹' }
      ]
    },
    {
      id: 'hra-exemption-calculator',
      name: 'HRA Tax Exemption Calculator',
      description: 'Compute eligible House Rent Allowance (HRA) tax exemption under Old Regime rules.',
      tags: ['hra', 'salary', 'tax', 'rent', 'india'],
      aliases: ['house rent allowance calculator'],
      icon: 'Receipt',
      fields: [
        { id: 'basic', label: 'Annual Basic + DA', type: 'number', defaultValue: 600000, min: 0, prefix: '₹' },
        { id: 'hra', label: 'Annual HRA Received', type: 'number', defaultValue: 240000, min: 0, prefix: '₹' },
        { id: 'rent', label: 'Annual Rent Paid', type: 'number', defaultValue: 216000, min: 0, prefix: '₹' },
        { id: 'metroPct', label: 'City Allowance (50% Metro / 40% Non-Metro)', type: 'number', defaultValue: 50, min: 40, max: 50, suffix: '%' }
      ],
      customTitle: 'Exempt HRA Amount',
      customPrefix: '₹',
      customExpression: 'max(0, min(hra, min((metroPct / 100) * basic, rent - 0.1 * basic)))',
      secondaryExpressions: [
        { id: 'taxableHra', label: 'Taxable HRA', expression: 'max(0, hra - max(0, min(hra, min((metroPct / 100) * basic, rent - 0.1 * basic))))', prefix: '₹' }
      ]
    },
    {
      id: 'ctc-to-in-hand-salary',
      name: 'CTC to Monthly In-Hand Salary Estimator',
      description: 'Estimate monthly take-home pay from annual CTC after employer PF, employee PF, and tax deductions.',
      tags: ['ctc', 'in-hand', 'salary', 'take home', 'payroll'],
      aliases: ['salary calculator', 'take home pay'],
      icon: 'Receipt',
      fields: [
        { id: 'ctc', label: 'Annual CTC', type: 'number', defaultValue: 1200000, min: 0, step: 25000, prefix: '₹' },
        { id: 'deductionPct', label: 'Total PF + Tax + Prof. Tax %', type: 'number', defaultValue: 14, min: 0, max: 50, step: 0.5, suffix: '%' }
      ],
      customTitle: 'Estimated Monthly In-Hand',
      customPrefix: '₹',
      customExpression: '(ctc * (1 - deductionPct / 100)) / 12',
      secondaryExpressions: [{ id: 'annualNet', label: 'Annual Net Pay', expression: 'ctc * (1 - deductionPct / 100)', prefix: '₹' }]
    },
    {
      id: 'gratuity-calculator',
      name: 'Gratuity Calculator (India)',
      description: 'Calculate statutory employee gratuity using (15 × Last Drawn Salary × Years) / 26.',
      tags: ['gratuity', 'salary', 'india', 'hr', 'retirement'],
      aliases: ['employee gratuity formula'],
      icon: 'Calculator',
      fields: [
        { id: 'salary', label: 'Monthly Basic + DA', type: 'number', defaultValue: 50000, min: 1000, prefix: '₹' },
        { id: 'years', label: 'Completed Years', type: 'number', defaultValue: 6, min: 5, max: 50, suffix: 'yrs' }
      ],
      customTitle: 'Gratuity Payable',
      customPrefix: '₹',
      customExpression: '(15 * salary * years) / 26'
    },
    {
      id: 'vat-calculator',
      name: 'VAT / Sales Tax Calculator',
      description: 'Compute Value Added Tax (VAT) or sales tax and total price from net amount.',
      tags: ['vat', 'sales tax', 'tax', 'invoice', 'ecommerce'],
      aliases: ['sales tax calculator', 'add vat'],
      icon: 'Receipt',
      fields: [
        { id: 'price', label: 'Net Price', type: 'number', defaultValue: 250, min: 0, prefix: '$' },
        { id: 'rate', label: 'Tax / VAT Rate', type: 'number', defaultValue: 20, min: 0, max: 50, step: 0.5, suffix: '%' }
      ],
      customTitle: 'Total Price (Incl. Tax)',
      customPrefix: '$',
      customExpression: 'price * (1 + rate / 100)',
      secondaryExpressions: [{ id: 'tax', label: 'Tax Amount', expression: 'price * (rate / 100)', prefix: '$' }]
    },
    {
      id: 'reverse-vat-calculator',
      name: 'Reverse VAT / Tax Extractor',
      description: 'Extract pre-tax price and tax component from a tax-inclusive gross total.',
      tags: ['reverse vat', 'extract tax', 'inclusive tax'],
      aliases: ['remove vat', 'gross to net tax'],
      icon: 'Receipt',
      fields: [
        { id: 'gross', label: 'Gross Total', type: 'number', defaultValue: 120, min: 0, prefix: '$' },
        { id: 'rate', label: 'Tax Rate', type: 'number', defaultValue: 20, min: 0, max: 50, suffix: '%' }
      ],
      customTitle: 'Net Price (Excl. Tax)',
      customPrefix: '$',
      customExpression: 'gross / (1 + rate / 100)',
      secondaryExpressions: [{ id: 'tax', label: 'Tax Component', expression: 'gross - (gross / (1 + rate / 100))', prefix: '$' }]
    },
    {
      id: 'loan-prepayment-calculator',
      name: 'Loan Prepayment Interest Impact Estimator',
      description: 'Estimate interest saved when making a lump-sum principal prepayment on a loan.',
      tags: ['loan prepayment', 'home loan', 'interest saved', 'emi'],
      aliases: ['prepay loan calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'prepay', label: 'Prepayment Amount', type: 'number', defaultValue: 200000, min: 1000, prefix: '₹' },
        { id: 'rate', label: 'Loan Interest Rate', type: 'number', defaultValue: 8.5, min: 0.5, step: 0.1, suffix: '%' },
        { id: 'yearsLeft', label: 'Remaining Tenure', type: 'number', defaultValue: 15, min: 1, max: 30, suffix: 'yrs' }
      ],
      customTitle: 'Approx. Interest Saved',
      customPrefix: '₹',
      customExpression: 'prepay * (rate / 100) * yearsLeft * 0.58'
    },
    {
      id: 'credit-card-interest-calculator',
      name: 'Credit Card Revolving Interest Calculator',
      description: 'Calculate monthly and annualized interest charges on an unpaid credit card balance.',
      tags: ['credit card', 'apr', 'interest', 'debt', 'finance'],
      aliases: ['apr interest calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'balance', label: 'Unpaid Balance', type: 'number', defaultValue: 50000, min: 0, prefix: '₹' },
        { id: 'apr', label: 'Annual APR', type: 'number', defaultValue: 36, min: 0, max: 60, suffix: '%' },
        { id: 'days', label: 'Billing Days', type: 'number', defaultValue: 30, min: 1, max: 365, suffix: 'days' }
      ],
      customTitle: 'Interest Charge',
      customPrefix: '₹',
      customExpression: 'balance * (apr / 100) * (days / 365)'
    },
    {
      id: 'break-even-calculator',
      name: 'Break-Even Point Calculator',
      description: 'Find how many units you must sell to cover fixed costs given unit price and variable cost.',
      tags: ['break even', 'business', 'startup', 'pricing', 'units'],
      aliases: ['bep calculator', 'startup break even'],
      icon: 'Calculator',
      fields: [
        { id: 'fixed', label: 'Fixed Costs', type: 'number', defaultValue: 100000, min: 0, prefix: '$' },
        { id: 'price', label: 'Selling Price / Unit', type: 'number', defaultValue: 50, min: 0.01, prefix: '$' },
        { id: 'variable', label: 'Variable Cost / Unit', type: 'number', defaultValue: 30, min: 0, prefix: '$' }
      ],
      customTitle: 'Break-Even Units',
      customUnit: 'units',
      customExpression: 'ceil(fixed / max(0.01, price - variable))',
      secondaryExpressions: [
        { id: 'rev', label: 'Break-Even Revenue', expression: 'ceil(fixed / max(0.01, price - variable)) * price', prefix: '$' },
        { id: 'contrib', label: 'Contribution / Unit', expression: 'price - variable', prefix: '$' }
      ]
    },
    {
      id: 'profit-margin-calculator',
      name: 'Profit Margin & Markup Calculator',
      description: 'Calculate gross profit margin %, markup %, and net profit from cost and selling price.',
      tags: ['margin', 'markup', 'profit', 'ecommerce', 'pricing'],
      aliases: ['gross margin calculator', 'selling price margin'],
      icon: 'Percent',
      fields: [
        { id: 'cost', label: 'Cost Price', type: 'number', defaultValue: 60, min: 0, prefix: '$' },
        { id: 'revenue', label: 'Selling Price', type: 'number', defaultValue: 100, min: 0.01, prefix: '$' }
      ],
      customTitle: 'Gross Margin',
      customUnit: '%',
      customExpression: '((revenue - cost) / revenue) * 100',
      secondaryExpressions: [
        { id: 'markup', label: 'Markup %', expression: '((revenue - cost) / max(0.01, cost)) * 100', unit: '%' },
        { id: 'profit', label: 'Gross Profit', expression: 'revenue - cost', prefix: '$' }
      ]
    },
    {
      id: 'markup-pricing-calculator',
      name: 'Markup to Selling Price Calculator',
      description: 'Compute final selling price and margin % from unit cost and desired markup percentage.',
      tags: ['markup', 'retail', 'pricing', 'cost'],
      aliases: ['cost plus markup calculator'],
      icon: 'Percent',
      fields: [
        { id: 'cost', label: 'Item Cost', type: 'number', defaultValue: 400, min: 0, prefix: '₹' },
        { id: 'markup', label: 'Markup %', type: 'number', defaultValue: 35, min: 0, suffix: '%' }
      ],
      customTitle: 'Selling Price',
      customPrefix: '₹',
      customExpression: 'cost * (1 + markup / 100)',
      secondaryExpressions: [{ id: 'profit', label: 'Profit per Unit', expression: 'cost * (markup / 100)', prefix: '₹' }]
    },
    {
      id: 'discount-calculator',
      name: 'Discount & Sale Price Calculator',
      description: 'Calculate sale price and money saved from original price and discount percentage.',
      tags: ['discount', 'sale', 'shopping', 'percentage off'],
      aliases: ['percent off calculator', 'sale price calculator'],
      icon: 'Percent',
      fields: [
        { id: 'original', label: 'Original Price', type: 'number', defaultValue: 2000, min: 0, prefix: '₹' },
        { id: 'discount', label: 'Discount', type: 'number', defaultValue: 25, min: 0, max: 100, suffix: '%' }
      ],
      customTitle: 'Final Sale Price',
      customPrefix: '₹',
      customExpression: 'original * (1 - discount / 100)',
      secondaryExpressions: [{ id: 'saved', label: 'You Save', expression: 'original * (discount / 100)', prefix: '₹' }]
    },
    {
      id: 'double-discount-calculator',
      name: 'Stacked / Double Discount Calculator',
      description: 'Calculate true final price when two sequential discounts (e.g. 20% + 10% off) are applied.',
      tags: ['double discount', 'stacked discount', 'coupon', 'shopping'],
      aliases: ['two discounts calculator'],
      icon: 'Percent',
      fields: [
        { id: 'price', label: 'Original Price', type: 'number', defaultValue: 1000, min: 0, prefix: '₹' },
        { id: 'd1', label: 'First Discount', type: 'number', defaultValue: 20, min: 0, max: 100, suffix: '%' },
        { id: 'd2', label: 'Extra Discount', type: 'number', defaultValue: 10, min: 0, max: 100, suffix: '%' }
      ],
      customTitle: 'Final Price',
      customPrefix: '₹',
      customExpression: 'price * (1 - d1/100) * (1 - d2/100)',
      secondaryExpressions: [
        { id: 'effective', label: 'Effective Discount %', expression: '(1 - (1 - d1/100) * (1 - d2/100)) * 100', unit: '%' }
      ]
    },
    {
      id: 'tip-split-calculator',
      name: 'Restaurant Tip & Bill Split Calculator',
      description: 'Split a restaurant bill evenly across people including tip percentage.',
      tags: ['tip', 'bill split', 'restaurant', 'dining'],
      aliases: ['split bill calculator', 'tip calculator'],
      icon: 'Receipt',
      fields: [
        { id: 'bill', label: 'Total Bill', type: 'number', defaultValue: 120, min: 0, prefix: '$' },
        { id: 'tip', label: 'Tip %', type: 'number', defaultValue: 15, min: 0, max: 100, suffix: '%' },
        { id: 'people', label: 'People', type: 'number', defaultValue: 4, min: 1, max: 100 }
      ],
      customTitle: 'Per Person Total',
      customPrefix: '$',
      customExpression: '(bill * (1 + tip / 100)) / max(1, people)',
      secondaryExpressions: [
        { id: 'tipAmt', label: 'Total Tip', expression: 'bill * (tip / 100)', prefix: '$' },
        { id: 'grand', label: 'Grand Total', expression: 'bill * (1 + tip / 100)', prefix: '$' }
      ]
    },
    {
      id: 'hourly-to-annual-salary',
      name: 'Hourly Wage to Annual Salary Calculator',
      description: 'Convert hourly pay rate into weekly, monthly, and annual salary.',
      tags: ['hourly', 'salary', 'wage', 'income', 'freelance'],
      aliases: ['hourly rate to annual'],
      icon: 'Calculator',
      fields: [
        { id: 'hourly', label: 'Hourly Rate', type: 'number', defaultValue: 50, min: 0, prefix: '$' },
        { id: 'hoursPerWeek', label: 'Hours / Week', type: 'number', defaultValue: 40, min: 1, max: 100 },
        { id: 'weeksPerYear', label: 'Weeks / Year', type: 'number', defaultValue: 52, min: 1, max: 52 }
      ],
      customTitle: 'Annual Salary',
      customPrefix: '$',
      customExpression: 'hourly * hoursPerWeek * weeksPerYear',
      secondaryExpressions: [
        { id: 'monthly', label: 'Monthly Average', expression: '(hourly * hoursPerWeek * weeksPerYear) / 12', prefix: '$' },
        { id: 'weekly', label: 'Weekly Pay', expression: 'hourly * hoursPerWeek', prefix: '$' }
      ]
    },
    {
      id: 'annual-to-hourly-wage',
      name: 'Annual Salary to Hourly Rate Calculator',
      description: 'Convert annual compensation into equivalent hourly, daily, and weekly rates.',
      tags: ['annual salary', 'hourly wage', 'paycheck'],
      aliases: ['salary to hourly'],
      icon: 'Calculator',
      fields: [
        { id: 'annual', label: 'Annual Salary', type: 'number', defaultValue: 100000, min: 0, prefix: '$' },
        { id: 'hoursPerWeek', label: 'Hours / Week', type: 'number', defaultValue: 40, min: 1, max: 100 }
      ],
      customTitle: 'Hourly Rate',
      customPrefix: '$',
      customExpression: 'annual / (hoursPerWeek * 52)',
      secondaryExpressions: [
        { id: 'daily', label: 'Daily Pay (5d/wk)', expression: 'annual / 260', prefix: '$' }
      ]
    },
    {
      id: 'commission-calculator',
      name: 'Sales Commission Calculator',
      description: 'Calculate sales commission earned and total payout with base salary.',
      tags: ['commission', 'sales', 'bonus', 'payout'],
      aliases: ['sales commission rate'],
      icon: 'Percent',
      fields: [
        { id: 'sales', label: 'Total Sales', type: 'number', defaultValue: 500000, min: 0, prefix: '₹' },
        { id: 'rate', label: 'Commission Rate', type: 'number', defaultValue: 5, min: 0, max: 100, step: 0.25, suffix: '%' },
        { id: 'base', label: 'Base Salary', type: 'number', defaultValue: 30000, min: 0, prefix: '₹' }
      ],
      customTitle: 'Commission Earned',
      customPrefix: '₹',
      customExpression: 'sales * (rate / 100)',
      secondaryExpressions: [{ id: 'total', label: 'Total Payout', expression: 'base + sales * (rate / 100)', prefix: '₹' }]
    },
    {
      id: 'unit-price-calculator',
      name: 'Unit Price & Value Comparator',
      description: 'Find exact cost per unit (gram, ml, piece) to spot the best grocery or bulk deal.',
      tags: ['unit price', 'grocery', 'cost per gram', 'shopping'],
      aliases: ['price per unit calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'price', label: 'Pack Price', type: 'number', defaultValue: 240, min: 0, prefix: '₹' },
        { id: 'qty', label: 'Quantity / Weight', type: 'number', defaultValue: 750, min: 0.01 }
      ],
      customTitle: 'Price per Single Unit',
      customPrefix: '₹',
      customDecimals: 4,
      customExpression: 'price / max(0.0001, qty)',
      secondaryExpressions: [{ id: 'per100', label: 'Price per 100 Units', expression: '(price / max(0.0001, qty)) * 100', prefix: '₹' }]
    },
    // Health & Fitness
    {
      id: 'bmr-calculator',
      name: 'BMR (Basal Metabolic Rate) Calculator',
      description: 'Calculate resting Basal Metabolic Rate (Mifflin-St Jeor equation) in kcal/day.',
      tags: ['bmr', 'metabolism', 'calories', 'health', 'fitness'],
      aliases: ['basal metabolic rate', 'resting calories'],
      icon: 'HeartPulse',
      fields: [
        { id: 'weight', label: 'Weight', type: 'number', defaultValue: 70, min: 20, suffix: 'kg' },
        { id: 'height', label: 'Height', type: 'number', defaultValue: 175, min: 80, suffix: 'cm' },
        { id: 'age', label: 'Age', type: 'number', defaultValue: 28, min: 10, max: 110, suffix: 'yrs' },
        { id: 'sexOffset', label: 'Sex Constant (+5 Male / -161 Female)', type: 'select', defaultValue: '5', options: [{ label: 'Male (+5)', value: '5' }, { label: 'Female (-161)', value: '-161' }] }
      ],
      customTitle: 'Basal Metabolic Rate (BMR)',
      customUnit: 'kcal/day',
      customDecimals: 0,
      customExpression: '10 * weight + 6.25 * height - 5 * age + sexOffset'
    },
    {
      id: 'tdee-calculator',
      name: 'TDEE (Total Daily Energy Expenditure) Calculator',
      description: 'Estimate daily maintenance calories based on BMR and weekly physical activity level.',
      tags: ['tdee', 'calories', 'maintenance', 'fitness', 'diet'],
      aliases: ['daily calorie burn', 'maintenance calories'],
      icon: 'HeartPulse',
      fields: [
        { id: 'weight', label: 'Weight', type: 'number', defaultValue: 70, min: 20, suffix: 'kg' },
        { id: 'height', label: 'Height', type: 'number', defaultValue: 175, min: 80, suffix: 'cm' },
        { id: 'age', label: 'Age', type: 'number', defaultValue: 28, min: 10, max: 110, suffix: 'yrs' },
        {
          id: 'activity',
          label: 'Activity Multiplier',
          type: 'select',
          defaultValue: '1.55',
          options: [
            { label: 'Sedentary (1.2)', value: '1.2' },
            { label: 'Light Exercise (1.375)', value: '1.375' },
            { label: 'Moderate 3–5d/wk (1.55)', value: '1.55' },
            { label: 'Very Active (1.725)', value: '1.725' },
            { label: 'Athlete (1.9)', value: '1.9' }
          ]
        }
      ],
      customTitle: 'Maintenance TDEE',
      customUnit: 'kcal/day',
      customDecimals: 0,
      customExpression: '(10 * weight + 6.25 * height - 5 * age + 5) * activity',
      secondaryExpressions: [
        { id: 'cut', label: 'Mild Weight Loss (-500 kcal)', expression: '(10 * weight + 6.25 * height - 5 * age + 5) * activity - 500', unit: 'kcal' },
        { id: 'bulk', label: 'Lean Gain (+300 kcal)', expression: '(10 * weight + 6.25 * height - 5 * age + 5) * activity + 300', unit: 'kcal' }
      ]
    },
    {
      id: 'daily-water-intake-calculator',
      name: 'Daily Water Intake Calculator',
      description: 'Estimate recommended daily hydration in liters based on body weight and exercise duration.',
      tags: ['water', 'hydration', 'health', 'fitness'],
      aliases: ['how much water should i drink'],
      icon: 'HeartPulse',
      fields: [
        { id: 'weightKg', label: 'Body Weight', type: 'number', defaultValue: 70, min: 20, suffix: 'kg' },
        { id: 'exerciseMins', label: 'Daily Exercise', type: 'number', defaultValue: 30, min: 0, suffix: 'min' }
      ],
      customTitle: 'Recommended Daily Water',
      customUnit: 'Liters / day',
      customExpression: 'weightKg * 0.033 + (exerciseMins / 30) * 0.35',
      secondaryExpressions: [{ id: 'glasses', label: '250mL Glasses', expression: '(weightKg * 0.033 + (exerciseMins / 30) * 0.35) * 4', unit: 'glasses' }]
    },
    {
      id: 'ideal-body-weight-calculator',
      name: 'Ideal Body Weight Calculator (Devine Formula)',
      description: 'Estimate ideal body weight range based on height in centimeters.',
      tags: ['ideal weight', 'devine formula', 'health', 'fitness'],
      aliases: ['healthy weight for height'],
      icon: 'HeartPulse',
      fields: [
        { id: 'heightCm', label: 'Height', type: 'number', defaultValue: 175, min: 120, max: 230, suffix: 'cm' },
        { id: 'baseKg', label: 'Sex Baseline (50 Male / 45.5 Female)', type: 'select', defaultValue: '50', options: [{ label: 'Male (50 kg base)', value: '50' }, { label: 'Female (45.5 kg base)', value: '45.5' }] }
      ],
      customTitle: 'Ideal Weight (Devine)',
      customUnit: 'kg',
      customExpression: 'baseKg + 2.3 * max(0, (heightCm / 2.54) - 60)'
    },
    {
      id: 'protein-intake-calculator',
      name: 'Daily Protein Intake Calculator',
      description: 'Calculate recommended daily protein in grams based on weight and fitness goal.',
      tags: ['protein', 'macros', 'fitness', 'gym', 'nutrition'],
      aliases: ['how much protein per day'],
      icon: 'HeartPulse',
      fields: [
        { id: 'weightKg', label: 'Weight', type: 'number', defaultValue: 70, min: 20, suffix: 'kg' },
        {
          id: 'factor',
          label: 'Goal Multiplier (g/kg)',
          type: 'select',
          defaultValue: '1.6',
          options: [
            { label: 'Sedentary RDA (0.8 g/kg)', value: '0.8' },
            { label: 'Active Fitness (1.4 g/kg)', value: '1.4' },
            { label: 'Muscle Hypertrophy (1.8 g/kg)', value: '1.8' },
            { label: 'Fat Loss Cut (2.2 g/kg)', value: '2.2' }
          ]
        }
      ],
      customTitle: 'Daily Protein Target',
      customUnit: 'g / day',
      customDecimals: 0,
      customExpression: 'weightKg * factor',
      secondaryExpressions: [{ id: 'cals', label: 'Calories from Protein', expression: 'weightKg * factor * 4', unit: 'kcal' }]
    },
    {
      id: 'heart-rate-zones-calculator',
      name: 'Target Heart Rate & Cardio Zones Calculator',
      description: 'Calculate Maximum Heart Rate (220 − age) and Zone 2 fat-burn / aerobic training range.',
      tags: ['heart rate', 'cardio', 'zone 2', 'running', 'fitness'],
      aliases: ['max heart rate calculator', 'hr zones'],
      icon: 'HeartPulse',
      fields: [{ id: 'age', label: 'Age', type: 'number', defaultValue: 30, min: 10, max: 100, suffix: 'yrs' }],
      customTitle: 'Estimated Max Heart Rate',
      customUnit: 'bpm',
      customDecimals: 0,
      customExpression: '220 - age',
      secondaryExpressions: [
        { id: 'z2Low', label: 'Zone 2 Min (60%)', expression: '(220 - age) * 0.6', unit: 'bpm' },
        { id: 'z2High', label: 'Zone 2 Max (70%)', expression: '(220 - age) * 0.7', unit: 'bpm' },
        { id: 'z4High', label: 'Threshold (85%)', expression: '(220 - age) * 0.85', unit: 'bpm' }
      ]
    },
    {
      id: 'running-pace-calculator',
      name: 'Running Pace & Speed Calculator',
      description: 'Compute running pace in min/km and average speed in km/h from distance and finish time.',
      tags: ['running', 'pace', 'marathon', '5k', '10k', 'fitness'],
      aliases: ['min/km pace calculator'],
      icon: 'HeartPulse',
      fields: [
        { id: 'distKm', label: 'Distance', type: 'number', defaultValue: 10, min: 0.1, step: 0.5, suffix: 'km' },
        { id: 'timeMins', label: 'Total Time', type: 'number', defaultValue: 50, min: 1, suffix: 'min' }
      ],
      customTitle: 'Average Pace',
      customUnit: 'min / km',
      customExpression: 'timeMins / max(0.01, distKm)',
      secondaryExpressions: [
        { id: 'speed', label: 'Average Speed', expression: 'distKm / (timeMins / 60)', unit: 'km/h' },
        { id: 'paceMi', label: 'Pace per Mile', expression: '(timeMins / max(0.01, distKm)) * 1.609344', unit: 'min/mi' }
      ]
    },
    {
      id: 'body-fat-deurenberg-estimator',
      name: 'Body Fat % Estimator (BMI Method)',
      description: 'Estimate body fat percentage using age, weight, height, and sex via Deurenberg formula.',
      tags: ['body fat', 'bmi', 'fitness', 'health'],
      aliases: ['body fat percentage calculator'],
      icon: 'HeartPulse',
      fields: [
        { id: 'weightKg', label: 'Weight', type: 'number', defaultValue: 70, min: 20, suffix: 'kg' },
        { id: 'heightCm', label: 'Height', type: 'number', defaultValue: 175, min: 80, suffix: 'cm' },
        { id: 'age', label: 'Age', type: 'number', defaultValue: 28, min: 10, max: 100, suffix: 'yrs' },
        { id: 'sex', label: 'Sex Factor (1 Male / 0 Female)', type: 'select', defaultValue: '1', options: [{ label: 'Male', value: '1' }, { label: 'Female', value: '0' }] }
      ],
      customTitle: 'Estimated Body Fat',
      customUnit: '%',
      customExpression: '1.2 * (weightKg / pow(heightCm / 100, 2)) + 0.23 * age - 10.8 * sex - 5.4'
    },
    {
      id: 'waist-to-height-ratio-calculator',
      name: 'Waist-to-Height Ratio (WHtR) Calculator',
      description: 'Check central adiposity health index (target < 0.50) from waist circumference and height.',
      tags: ['waist to height', 'health', 'fitness', 'whtr'],
      aliases: ['whtr calculator'],
      icon: 'HeartPulse',
      fields: [
        { id: 'waistCm', label: 'Waist', type: 'number', defaultValue: 82, min: 40, suffix: 'cm' },
        { id: 'heightCm', label: 'Height', type: 'number', defaultValue: 175, min: 80, suffix: 'cm' }
      ],
      customTitle: 'Waist-to-Height Ratio',
      customExpression: 'waistCm / max(1, heightCm)'
    },
    {
      id: 'one-rep-max-calculator',
      name: '1RM (One-Rep Max) Strength Calculator',
      description: 'Estimate your barbell one-rep maximum using Epley formula from lifted weight and reps.',
      tags: ['1rm', 'gym', 'strength', 'powerlifting', 'fitness'],
      aliases: ['bench press 1rm', 'squat 1rm'],
      icon: 'HeartPulse',
      fields: [
        { id: 'weight', label: 'Weight Lifted', type: 'number', defaultValue: 80, min: 1, suffix: 'kg' },
        { id: 'reps', label: 'Reps Completed', type: 'number', defaultValue: 5, min: 1, max: 30 }
      ],
      customTitle: 'Estimated 1RM (Epley)',
      customUnit: 'kg',
      customExpression: 'weight * (1 + reps / 30)',
      secondaryExpressions: [
        { id: 'p85', label: '85% Working Weight', expression: '0.85 * weight * (1 + reps / 30)', unit: 'kg' },
        { id: 'p70', label: '70% Volume Weight', expression: '0.70 * weight * (1 + reps / 30)', unit: 'kg' }
      ]
    },
    {
      id: 'sleep-cycle-duration-calculator',
      name: 'Sleep Cycle (90-Min) Duration Calculator',
      description: 'Calculate total sleep hours and optimal 90-minute REM/deep cycles.',
      tags: ['sleep', 'rem', 'sleep cycle', 'health'],
      aliases: ['sleep cycles calculator'],
      icon: 'HeartPulse',
      fields: [{ id: 'cycles', label: '90-Minute Cycles', type: 'number', defaultValue: 5, min: 1, max: 8 }],
      customTitle: 'Total Sleep Duration',
      customUnit: 'hours',
      customExpression: '(cycles * 90) / 60',
      secondaryExpressions: [{ id: 'mins', label: 'Minutes Asleep', expression: 'cycles * 90', unit: 'min' }]
    },
    {
      id: 'steps-to-calories-distance-calculator',
      name: 'Daily Steps to Distance & Calories Calculator',
      description: 'Convert daily step count into kilometers walked and estimated calories burned.',
      tags: ['steps', 'walking', 'calories', 'fitness'],
      aliases: ['10000 steps to km', 'steps to calories'],
      icon: 'HeartPulse',
      fields: [
        { id: 'steps', label: 'Step Count', type: 'number', defaultValue: 10000, min: 0, step: 500 },
        { id: 'strideCm', label: 'Stride Length', type: 'number', defaultValue: 75, min: 40, max: 120, suffix: 'cm' }
      ],
      customTitle: 'Distance Walked',
      customUnit: 'km',
      customExpression: '(steps * strideCm) / 100000',
      secondaryExpressions: [{ id: 'kcal', label: 'Approx. Calories Burned', expression: 'steps * 0.04', unit: 'kcal' }]
    },
    // Math, Academic & Engineering
    {
      id: 'cgpa-to-percentage-calculator',
      name: 'CGPA to Percentage Calculator (CBSE / Univ)',
      description: 'Convert 10-point CGPA to Percentage using standard 9.5× multiplier or custom university scale.',
      tags: ['cgpa', 'percentage', 'cbse', 'college', 'grades'],
      aliases: ['cgpa to %', 'gpa to percentage'],
      icon: 'Calculator',
      fields: [
        { id: 'cgpa', label: 'CGPA (out of 10)', type: 'number', defaultValue: 8.4, min: 0, max: 10, step: 0.1 },
        { id: 'factor', label: 'Multiplier (9.5 CBSE / 10 Univ)', type: 'number', defaultValue: 9.5, min: 1, max: 15, step: 0.5 }
      ],
      customTitle: 'Equivalent Percentage',
      customUnit: '%',
      customExpression: 'min(100, cgpa * factor)'
    },
    {
      id: 'percentage-to-cgpa-calculator',
      name: 'Percentage to CGPA Calculator',
      description: 'Convert academic percentage marks back into 10-point CGPA.',
      tags: ['percentage', 'cgpa', 'marks', 'academic'],
      aliases: ['marks to cgpa'],
      icon: 'Calculator',
      fields: [
        { id: 'pct', label: 'Percentage', type: 'number', defaultValue: 85, min: 0, max: 100, suffix: '%' },
        { id: 'factor', label: 'Divisor (9.5 or 10)', type: 'number', defaultValue: 9.5, min: 1, max: 15, step: 0.5 }
      ],
      customTitle: 'Estimated CGPA',
      customUnit: '/ 10',
      customExpression: 'min(10, pct / factor)'
    },
    {
      id: 'attendance-calculator',
      name: 'College Attendance 75% Calculator',
      description: 'Check current attendance percentage and how many classes you can bunk or must attend for 75%.',
      tags: ['attendance', 'college', 'bunk', '75 percent', 'student'],
      aliases: ['bunk calculator', 'attendance tracker'],
      icon: 'Calculator',
      fields: [
        { id: 'attended', label: 'Classes Attended', type: 'number', defaultValue: 32, min: 0 },
        { id: 'total', label: 'Total Classes Held', type: 'number', defaultValue: 40, min: 1 },
        { id: 'target', label: 'Target %', type: 'number', defaultValue: 75, min: 1, max: 100, suffix: '%' }
      ],
      customTitle: 'Current Attendance',
      customUnit: '%',
      customExpression: '(attended / max(1, total)) * 100',
      secondaryExpressions: [
        { id: 'canBunk', label: 'Safe Bunks Available', expression: 'max(0, floor((attended / (target / 100)) - total))', unit: 'classes' },
        { id: 'mustAttend', label: 'Classes Needed (if below)', expression: 'max(0, ceil(((target / 100) * total - attended) / max(0.01, 1 - target / 100)))', unit: 'classes' }
      ]
    },
    {
      id: 'percentage-calculator',
      name: 'Percentage Calculator (X% of Y)',
      description: 'Compute X percent of Y, percentage share, and increase/decrease helpers.',
      tags: ['percentage', 'percent', 'math', 'ratio'],
      aliases: ['what is x percent of y'],
      icon: 'Percent',
      fields: [
        { id: 'pct', label: 'Percentage (X)', type: 'number', defaultValue: 15, suffix: '%' },
        { id: 'total', label: 'Of Number (Y)', type: 'number', defaultValue: 400 }
      ],
      customTitle: 'X% of Y',
      customExpression: '(pct / 100) * total',
      secondaryExpressions: [
        { id: 'added', label: 'Y + X%', expression: 'total * (1 + pct / 100)' },
        { id: 'sub', label: 'Y - X%', expression: 'total * (1 - pct / 100)' }
      ]
    },
    {
      id: 'percentage-change-calculator',
      name: 'Percentage Increase / Decrease Calculator',
      description: 'Measure percentage growth or decline from an old value to a new value.',
      tags: ['percentage change', 'growth', 'delta', 'math'],
      aliases: ['percent increase calculator', 'percent decrease'],
      icon: 'Percent',
      fields: [
        { id: 'oldVal', label: 'Original Value', type: 'number', defaultValue: 120 },
        { id: 'newVal', label: 'New Value', type: 'number', defaultValue: 150 }
      ],
      customTitle: 'Percentage Change',
      customUnit: '%',
      customExpression: '((newVal - oldVal) / max(0.0001, abs(oldVal))) * 100',
      secondaryExpressions: [{ id: 'diff', label: 'Absolute Difference', expression: 'newVal - oldVal' }]
    },
    {
      id: 'quadratic-equation-solver',
      name: 'Quadratic Equation Roots Solver (ax² + bx + c = 0)',
      description: 'Compute discriminant Δ = b² − 4ac and real roots x₁, x₂ for quadratic equations.',
      tags: ['quadratic', 'algebra', 'roots', 'math', 'polynomial'],
      aliases: ['quadratic formula calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'a', label: 'Coefficient a', type: 'number', defaultValue: 1 },
        { id: 'b', label: 'Coefficient b', type: 'number', defaultValue: -5 },
        { id: 'c', label: 'Coefficient c', type: 'number', defaultValue: 6 }
      ],
      customTitle: 'Discriminant (b² − 4ac)',
      customExpression: 'b * b - 4 * a * c',
      secondaryExpressions: [
        { id: 'x1', label: 'Root x₁ (if Δ ≥ 0)', expression: '(-b + sqrt(max(0, b*b - 4*a*c))) / (2 * a)' },
        { id: 'x2', label: 'Root x₂ (if Δ ≥ 0)', expression: '(-b - sqrt(max(0, b*b - 4*a*c))) / (2 * a)' }
      ]
    },
    {
      id: 'permutation-npr-calculator',
      name: 'Permutation Calculator (nPr)',
      description: 'Compute ordered arrangements nPr = n! / (n − r)! instantly.',
      tags: ['permutation', 'npr', 'combinatorics', 'probability', 'math'],
      aliases: ['npr calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'n', label: 'Total Items (n)', type: 'number', defaultValue: 10, min: 0, max: 170 },
        { id: 'r', label: 'Chosen Items (r)', type: 'number', defaultValue: 3, min: 0, max: 170 }
      ],
      customTitle: 'Permutations (nPr)',
      customDecimals: 0,
      customExpression: 'nPr(n, r)'
    },
    {
      id: 'combination-ncr-calculator',
      name: 'Combination Calculator (nCr)',
      description: 'Compute unordered combinations nCr = n! / (r! (n − r)!) instantly.',
      tags: ['combination', 'ncr', 'binomial', 'probability', 'math'],
      aliases: ['ncr calculator', 'n choose r'],
      icon: 'Calculator',
      fields: [
        { id: 'n', label: 'Total Items (n)', type: 'number', defaultValue: 10, min: 0, max: 170 },
        { id: 'r', label: 'Chosen Items (r)', type: 'number', defaultValue: 3, min: 0, max: 170 }
      ],
      customTitle: 'Combinations (nCr)',
      customDecimals: 0,
      customExpression: 'nCr(n, r)'
    },
    {
      id: 'z-score-calculator',
      name: 'Z-Score (Standard Score) Calculator',
      description: 'Compute statistical Z-score = (x − μ) / σ from value, population mean, and standard deviation.',
      tags: ['z score', 'statistics', 'standard deviation', 'normal distribution'],
      aliases: ['standard score calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'x', label: 'Observed Value (x)', type: 'number', defaultValue: 85 },
        { id: 'mean', label: 'Mean (μ)', type: 'number', defaultValue: 75 },
        { id: 'sd', label: 'Std Deviation (σ)', type: 'number', defaultValue: 5, min: 0.0001 }
      ],
      customTitle: 'Z-Score',
      customDecimals: 4,
      customExpression: '(x - mean) / max(0.0001, sd)'
    },
    {
      id: 'circle-geometry-calculator',
      name: 'Circle Area & Circumference Calculator',
      description: 'Calculate circle area (πr²), circumference (2πr), and diameter from radius.',
      tags: ['circle', 'geometry', 'area', 'circumference', 'pi'],
      aliases: ['area of circle calculator'],
      icon: 'Calculator',
      fields: [{ id: 'r', label: 'Radius (r)', type: 'number', defaultValue: 7, min: 0 }],
      customTitle: 'Circle Area',
      customExpression: 'PI * r * r',
      secondaryExpressions: [
        { id: 'circ', label: 'Circumference', expression: '2 * PI * r' },
        { id: 'diam', label: 'Diameter', expression: '2 * r' }
      ]
    },
    {
      id: 'sphere-geometry-calculator',
      name: 'Sphere Volume & Surface Area Calculator',
      description: 'Calculate sphere volume (4/3 πr³) and surface area (4πr²) from radius.',
      tags: ['sphere', 'volume', 'surface area', 'geometry'],
      aliases: ['volume of sphere'],
      icon: 'Calculator',
      fields: [{ id: 'r', label: 'Radius (r)', type: 'number', defaultValue: 5, min: 0 }],
      customTitle: 'Sphere Volume',
      customExpression: '(4 / 3) * PI * pow(r, 3)',
      secondaryExpressions: [{ id: 'sa', label: 'Surface Area', expression: '4 * PI * r * r' }]
    },
    {
      id: 'triangle-area-calculator',
      name: 'Triangle Area & Hypotenuse Calculator',
      description: 'Compute triangle area (½ × base × height) and right-triangle hypotenuse.',
      tags: ['triangle', 'area', 'pythagoras', 'hypotenuse', 'geometry'],
      aliases: ['pythagorean theorem calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'b', label: 'Base', type: 'number', defaultValue: 6, min: 0 },
        { id: 'h', label: 'Height', type: 'number', defaultValue: 8, min: 0 }
      ],
      customTitle: 'Triangle Area',
      customExpression: '0.5 * b * h',
      secondaryExpressions: [{ id: 'hyp', label: 'Right-Triangle Hypotenuse', expression: 'sqrt(b * b + h * h)' }]
    },
    {
      id: 'cylinder-volume-calculator',
      name: 'Cylinder Volume & Surface Area Calculator',
      description: 'Calculate cylinder volume (πr²h) and total surface area from radius and height.',
      tags: ['cylinder', 'volume', 'geometry', 'tank'],
      aliases: ['cylinder tank volume'],
      icon: 'Calculator',
      fields: [
        { id: 'r', label: 'Radius (r)', type: 'number', defaultValue: 4, min: 0 },
        { id: 'h', label: 'Height (h)', type: 'number', defaultValue: 10, min: 0 }
      ],
      customTitle: 'Cylinder Volume',
      customExpression: 'PI * r * r * h',
      secondaryExpressions: [{ id: 'sa', label: 'Total Surface Area', expression: '2 * PI * r * (r + h)' }]
    },
    {
      id: 'cone-volume-calculator',
      name: 'Cone Volume & Slant Height Calculator',
      description: 'Calculate right circular cone volume (⅓ πr²h) and slant height.',
      tags: ['cone', 'volume', 'geometry'],
      aliases: ['volume of cone'],
      icon: 'Calculator',
      fields: [
        { id: 'r', label: 'Radius (r)', type: 'number', defaultValue: 3, min: 0 },
        { id: 'h', label: 'Height (h)', type: 'number', defaultValue: 4, min: 0 }
      ],
      customTitle: 'Cone Volume',
      customExpression: '(1 / 3) * PI * r * r * h',
      secondaryExpressions: [{ id: 'slant', label: 'Slant Height', expression: 'sqrt(r * r + h * h)' }]
    },
    {
      id: 'ohms-law-voltage-calculator',
      name: "Ohm's Law Calculator (V = I × R & Power)",
      description: 'Compute Voltage (V) and Electrical Power (W) from Current (A) and Resistance (Ω).',
      tags: ['ohms law', 'voltage', 'current', 'resistance', 'electronics'],
      aliases: ['v = ir calculator', 'electrical ohm law'],
      icon: 'Calculator',
      fields: [
        { id: 'i', label: 'Current (I)', type: 'number', defaultValue: 2, min: 0, step: 0.1, suffix: 'A' },
        { id: 'r', label: 'Resistance (R)', type: 'number', defaultValue: 12, min: 0, step: 0.5, suffix: 'Ω' }
      ],
      customTitle: 'Voltage (V)',
      customUnit: 'V',
      customExpression: 'i * r',
      secondaryExpressions: [{ id: 'power', label: 'Power Dissipated', expression: 'i * i * r', unit: 'W' }]
    },
    {
      id: 'ohms-law-current-calculator',
      name: 'Electrical Current Calculator (I = P / V)',
      description: 'Compute Current (Amperes) and effective Resistance (Ω) from Power (W) and Voltage (V).',
      tags: ['amperes', 'watts to amps', 'electrical', 'power'],
      aliases: ['watts to amps calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'p', label: 'Power (P)', type: 'number', defaultValue: 1500, min: 0, suffix: 'W' },
        { id: 'v', label: 'Voltage (V)', type: 'number', defaultValue: 230, min: 1, suffix: 'V' }
      ],
      customTitle: 'Current (I)',
      customUnit: 'A',
      customExpression: 'p / max(0.01, v)',
      secondaryExpressions: [{ id: 'res', label: 'Load Resistance', expression: '(v * v) / max(0.01, p)', unit: 'Ω' }]
    },
    {
      id: 'voltage-divider-calculator',
      name: 'Resistor Voltage Divider Calculator',
      description: 'Compute output voltage Vout = Vin × R2 / (R1 + R2) for resistive voltage dividers.',
      tags: ['voltage divider', 'resistor', 'electronics', 'pcb'],
      aliases: ['vout divider calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'vin', label: 'Input Voltage (Vin)', type: 'number', defaultValue: 5, min: 0, step: 0.1, suffix: 'V' },
        { id: 'r1', label: 'Top Resistor (R1)', type: 'number', defaultValue: 1000, min: 1, suffix: 'Ω' },
        { id: 'r2', label: 'Bottom Resistor (R2)', type: 'number', defaultValue: 2000, min: 1, suffix: 'Ω' }
      ],
      customTitle: 'Output Voltage (Vout)',
      customUnit: 'V',
      customDecimals: 3,
      customExpression: 'vin * (r2 / max(1, r1 + r2))'
    },
    {
      id: 'parallel-resistor-calculator',
      name: 'Parallel & Series Resistor Calculator',
      description: 'Calculate equivalent parallel and series resistance for two resistors R1 and R2.',
      tags: ['resistor', 'parallel', 'series', 'electronics'],
      aliases: ['parallel resistance calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'r1', label: 'Resistor R1', type: 'number', defaultValue: 1000, min: 0.1, suffix: 'Ω' },
        { id: 'r2', label: 'Resistor R2', type: 'number', defaultValue: 2000, min: 0.1, suffix: 'Ω' }
      ],
      customTitle: 'Parallel Equivalent (R₁ ∥ R₂)',
      customUnit: 'Ω',
      customExpression: '(r1 * r2) / max(0.01, r1 + r2)',
      secondaryExpressions: [{ id: 'series', label: 'Series Equivalent (R₁ + R₂)', expression: 'r1 + r2', unit: 'Ω' }]
    },
    {
      id: 'fuel-cost-per-km-calculator',
      name: 'Fuel Cost per Km & Trip Cost Calculator',
      description: 'Calculate exact running fuel cost per kilometer and total trip fuel expense.',
      tags: ['fuel cost', 'mileage', 'trip', 'petrol', 'diesel'],
      aliases: ['petrol cost per km', 'road trip fuel calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'dist', label: 'Trip Distance', type: 'number', defaultValue: 350, min: 1, suffix: 'km' },
        { id: 'mileage', label: 'Vehicle Mileage', type: 'number', defaultValue: 18, min: 1, step: 0.5, suffix: 'km/L' },
        { id: 'fuelPrice', label: 'Fuel Price / Liter', type: 'number', defaultValue: 102, min: 1, prefix: '₹' }
      ],
      customTitle: 'Total Trip Fuel Cost',
      customPrefix: '₹',
      customExpression: '(dist / max(0.1, mileage)) * fuelPrice',
      secondaryExpressions: [
        { id: 'perKm', label: 'Cost per Km', expression: 'fuelPrice / max(0.1, mileage)', prefix: '₹' },
        { id: 'liters', label: 'Fuel Required', expression: 'dist / max(0.1, mileage)', unit: 'L' }
      ]
    },
    {
      id: 'ev-charging-cost-calculator',
      name: 'EV Charging Cost & Range Calculator',
      description: 'Calculate full battery charging cost from battery kWh capacity and electricity tariff.',
      tags: ['ev', 'electric vehicle', 'charging cost', 'kwh'],
      aliases: ['ev home charging cost'],
      icon: 'Calculator',
      fields: [
        { id: 'kwh', label: 'Battery Capacity', type: 'number', defaultValue: 40, min: 1, suffix: 'kWh' },
        { id: 'tariff', label: 'Electricity Tariff', type: 'number', defaultValue: 8, min: 0.1, step: 0.5, prefix: '₹' },
        { id: 'rangeKm', label: 'Real-World Range', type: 'number', defaultValue: 320, min: 10, suffix: 'km' }
      ],
      customTitle: 'Full Charge Cost (0–100%)',
      customPrefix: '₹',
      customExpression: 'kwh * tariff',
      secondaryExpressions: [{ id: 'perKm', label: 'Running Cost / Km', expression: '(kwh * tariff) / max(1, rangeKm)', prefix: '₹' }]
    },
    {
      id: 'speed-distance-time-calculator',
      name: 'Speed, Distance & Travel Time Calculator',
      description: 'Calculate travel time in hours and minutes from trip distance and average speed.',
      tags: ['speed', 'distance', 'time', 'travel', 'physics'],
      aliases: ['travel time calculator'],
      icon: 'Calculator',
      fields: [
        { id: 'distance', label: 'Distance', type: 'number', defaultValue: 240, min: 0, suffix: 'km' },
        { id: 'speed', label: 'Average Speed', type: 'number', defaultValue: 60, min: 1, suffix: 'km/h' }
      ],
      customTitle: 'Travel Time',
      customUnit: 'hours',
      customExpression: 'distance / max(0.1, speed)',
      secondaryExpressions: [{ id: 'mins', label: 'In Minutes', expression: '(distance / max(0.1, speed)) * 60', unit: 'min' }]
    },
    {
      id: 'kinetic-energy-calculator',
      name: 'Kinetic Energy Calculator (½mv²)',
      description: 'Compute mechanical kinetic energy in Joules from mass (kg) and velocity (m/s).',
      tags: ['kinetic energy', 'physics', 'velocity', 'mass', 'joules'],
      aliases: ['ke = 1/2 mv2'],
      icon: 'Calculator',
      fields: [
        { id: 'm', label: 'Mass (m)', type: 'number', defaultValue: 1200, min: 0, suffix: 'kg' },
        { id: 'v', label: 'Velocity (v)', type: 'number', defaultValue: 20, min: 0, suffix: 'm/s' }
      ],
      customTitle: 'Kinetic Energy',
      customUnit: 'J',
      customExpression: '0.5 * m * v * v',
      secondaryExpressions: [{ id: 'kj', label: 'In Kilojoules', expression: '(0.5 * m * v * v) / 1000', unit: 'kJ' }]
    }
  ];

  for (const cfg of customCalcs) {
    tools.push(customCalc(cfg));
  }

  // Add high-intent calculator variations & domain presets to exceed 110+ real tools cleanly
  const additionalCalcConfigs = [
    ['Weighted Grade Calculator', 'weighted-grade-calculator', 'Compute overall percentage from Exam, Assignment, and Project scores.', ['grade', 'weighted', 'school', 'academic'], [{ id: 'e', label: 'Exam (50%)', type: 'number', defaultValue: 84, suffix: '%' }, { id: 'a', label: 'Assignments (30%)', type: 'number', defaultValue: 92, suffix: '%' }, { id: 'p', label: 'Project (20%)', type: 'number', defaultValue: 88, suffix: '%' }], '0.5 * e + 0.3 * a + 0.2 * p', '%', ''],
    ['3-Number Mean Average Calculator', 'mean-average-calculator', 'Calculate arithmetic mean of three values.', ['mean', 'average', 'statistics'], [{ id: 'a', label: 'Value A', type: 'number', defaultValue: 10 }, { id: 'b', label: 'Value B', type: 'number', defaultValue: 20 }, { id: 'c', label: 'Value C', type: 'number', defaultValue: 30 }], '(a + b + c) / 3', '', ''],
    ['2-Value Percentage Difference Calculator', 'percentage-difference-calculator', 'Find symmetric percentage difference between two positive numbers.', ['percentage difference', 'math'], [{ id: 'a', label: 'Value A', type: 'number', defaultValue: 80 }, { id: 'b', label: 'Value B', type: 'number', defaultValue: 100 }], '(abs(a - b) / ((abs(a) + abs(b)) / 2)) * 100', '%', ''],
    ['Ratio & Proportion Cross-Multiplier (A:B = C:X)', 'ratio-proportion-solver', 'Solve missing proportion value X in A : B = C : X.', ['ratio', 'proportion', 'math'], [{ id: 'a', label: 'A', type: 'number', defaultValue: 4 }, { id: 'b', label: 'B', type: 'number', defaultValue: 10 }, { id: 'c', label: 'C', type: 'number', defaultValue: 12 }], '(b * c) / max(0.0001, a)', '', ''],
    ['Rectangle Area & Perimeter Calculator', 'rectangle-area-perimeter', 'Compute rectangle area, perimeter, and diagonal from length and width.', ['rectangle', 'area', 'perimeter', 'geometry'], [{ id: 'l', label: 'Length', type: 'number', defaultValue: 12 }, { id: 'w', label: 'Width', type: 'number', defaultValue: 8 }], 'l * w', 'sq units', ''],
    ['Cube Volume & Surface Area Calculator', 'cube-volume-surface-area', 'Calculate cube volume (a³) and surface area (6a²).', ['cube', 'volume', 'geometry'], [{ id: 'a', label: 'Side (a)', type: 'number', defaultValue: 5 }], 'pow(a, 3)', 'cubic units', ''],
    ['Square Area & Diagonal Calculator', 'square-area-diagonal', 'Calculate area and diagonal of a square from side length.', ['square', 'geometry', 'diagonal'], [{ id: 's', label: 'Side', type: 'number', defaultValue: 10 }], 's * s', 'sq units', ''],
    ['Trapezoid Area Calculator', 'trapezoid-area-calculator', 'Calculate trapezoid area ½(a + b)h.', ['trapezoid', 'geometry', 'area'], [{ id: 'a', label: 'Base a', type: 'number', defaultValue: 6 }, { id: 'b', label: 'Base b', type: 'number', defaultValue: 10 }, { id: 'h', label: 'Height h', type: 'number', defaultValue: 4 }], '0.5 * (a + b) * h', 'sq units', ''],
    ['Ohm Law Resistance Calculator (R = V / I)', 'ohms-law-resistance-calculator', 'Compute electrical resistance in Ohms from Voltage and Current.', ['resistance', 'ohms law', 'electronics'], [{ id: 'v', label: 'Voltage (V)', type: 'number', defaultValue: 12, suffix: 'V' }, { id: 'i', label: 'Current (I)', type: 'number', defaultValue: 0.5, suffix: 'A' }], 'v / max(0.0001, i)', 'Ω', ''],
    ['Capacitor Stored Energy Calculator (½CV²)', 'capacitor-energy-calculator', 'Calculate energy stored in a capacitor in Joules.', ['capacitor', 'energy', 'electronics'], [{ id: 'c', label: 'Capacitance (µF)', type: 'number', defaultValue: 1000, suffix: 'µF' }, { id: 'v', label: 'Voltage (V)', type: 'number', defaultValue: 12, suffix: 'V' }], '0.5 * (c / 1000000) * v * v', 'J', ''],
    ['Electricity Appliance Running Cost Calculator', 'electricity-cost-calculator', 'Estimate monthly electricity bill for an appliance based on wattage, hours/day, and tariff.', ['electricity', 'kwh', 'power bill', 'appliance'], [{ id: 'watts', label: 'Power Rating', type: 'number', defaultValue: 1500, suffix: 'W' }, { id: 'hrs', label: 'Hours / Day', type: 'number', defaultValue: 4, suffix: 'hrs' }, { id: 'rate', label: 'Cost / kWh', type: 'number', defaultValue: 8, prefix: '₹' }], '(watts / 1000) * hrs * 30 * rate', '', '₹'],
    ['Solar Panel Daily Output Estimator', 'solar-panel-output-calculator', 'Estimate daily kWh generated from solar system kW size and peak sun hours.', ['solar', 'kwh', 'renewable', 'energy'], [{ id: 'kw', label: 'System Size', type: 'number', defaultValue: 5, suffix: 'kW' }, { id: 'sunHrs', label: 'Peak Sun Hours', type: 'number', defaultValue: 5, suffix: 'hrs' }, { id: 'eff', label: 'System Efficiency', type: 'number', defaultValue: 80, suffix: '%' }], 'kw * sunHrs * (eff / 100)', 'kWh/day', ''],
    ['Freelance Day Rate & Project Fee Calculator', 'freelance-project-rate-calculator', 'Estimate project quote from estimated hours, hourly rate, and buffer %.', ['freelance', 'quote', 'pricing', 'hourly'], [{ id: 'hrs', label: 'Estimated Hours', type: 'number', defaultValue: 40 }, { id: 'rate', label: 'Hourly Rate', type: 'number', defaultValue: 75, prefix: '$' }, { id: 'buf', label: 'Contingency Buffer', type: 'number', defaultValue: 15, suffix: '%' }], 'hrs * rate * (1 + buf / 100)', '', '$'],
    ['SaaS Annual Recurring Revenue (ARR) Calculator', 'saas-arr-calculator', 'Calculate ARR and Annual Net Revenue from MRR and monthly churn %.', ['saas', 'arr', 'mrr', 'startup'], [{ id: 'mrr', label: 'Current MRR', type: 'number', defaultValue: 15000, prefix: '$' }], 'mrr * 12', '', '$'],
    ['Customer Acquisition Cost (CAC) Calculator', 'cac-calculator', 'Compute Customer Acquisition Cost from total marketing spend and new customers.', ['cac', 'marketing', 'saas', 'startup'], [{ id: 'spend', label: 'Marketing + Sales Spend', type: 'number', defaultValue: 10000, prefix: '$' }, { id: 'customers', label: 'New Customers', type: 'number', defaultValue: 50, min: 1 }], 'spend / max(1, customers)', '', '$'],
    ['Customer Lifetime Value (LTV) Calculator', 'ltv-calculator', 'Estimate SaaS Customer Lifetime Value from ARPA, gross margin %, and monthly churn %.', ['ltv', 'saas', 'startup', 'retention'], [{ id: 'arpa', label: 'Monthly ARPA', type: 'number', defaultValue: 49, prefix: '$' }, { id: 'margin', label: 'Gross Margin', type: 'number', defaultValue: 80, suffix: '%' }, { id: 'churn', label: 'Monthly Churn', type: 'number', defaultValue: 4, min: 0.1, suffix: '%' }], '(arpa * (margin / 100)) / (max(0.01, churn) / 100)', '', '$'],
    ['ROAS (Return on Ad Spend) Calculator', 'roas-calculator', 'Measure Return on Ad Spend multiple from ad revenue and ad spend.', ['roas', 'ads', 'marketing', 'ecommerce'], [{ id: 'rev', label: 'Ad Attributed Revenue', type: 'number', defaultValue: 25000, prefix: '$' }, { id: 'spend', label: 'Ad Spend', type: 'number', defaultValue: 5000, min: 1, prefix: '$' }], 'rev / max(1, spend)', '×', ''],
    ['Click-Through Rate (CTR) Calculator', 'ctr-calculator', 'Calculate ad or email Click-Through Rate % from clicks and impressions.', ['ctr', 'marketing', 'clicks', 'analytics'], [{ id: 'clicks', label: 'Clicks', type: 'number', defaultValue: 320 }, { id: 'impr', label: 'Impressions', type: 'number', defaultValue: 10000, min: 1 }], '(clicks / max(1, impr)) * 100', '%', ''],
    ['Conversion Rate Calculator', 'conversion-rate-calculator', 'Compute conversion rate % from conversions and total visitors.', ['conversion rate', 'cro', 'analytics'], [{ id: 'conv', label: 'Conversions', type: 'number', defaultValue: 45 }, { id: 'visits', label: 'Total Visitors', type: 'number', defaultValue: 1500, min: 1 }], '(conv / max(1, visits)) * 100', '%', ''],
    ['CPA (Cost Per Acquisition) Calculator', 'cpa-calculator', 'Compute Cost Per Acquisition from ad budget and total conversions.', ['cpa', 'ads', 'marketing'], [{ id: 'spend', label: 'Total Spend', type: 'number', defaultValue: 2000, prefix: '$' }, { id: 'conv', label: 'Conversions', type: 'number', defaultValue: 40, min: 1 }], 'spend / max(1, conv)', '', '$'],
    ['Gross Rental Yield Calculator', 'rental-yield-calculator', 'Calculate annual gross rental yield % for a real estate property.', ['rental yield', 'real estate', 'property', 'finance'], [{ id: 'rent', label: 'Monthly Rent', type: 'number', defaultValue: 25000, prefix: '₹' }, { id: 'propValue', label: 'Property Price', type: 'number', defaultValue: 7500000, min: 1, prefix: '₹' }], '((rent * 12) / max(1, propValue)) * 100', '%', ''],
    ['Price-to-Rent Ratio Calculator', 'price-to-rent-ratio', 'Compare buying vs renting using property price divided by annual rent.', ['real estate', 'buy vs rent', 'property'], [{ id: 'price', label: 'Home Price', type: 'number', defaultValue: 8000000, prefix: '₹' }, { id: 'monthlyRent', label: 'Monthly Rent', type: 'number', defaultValue: 25000, min: 1, prefix: '₹' }], 'price / max(1, monthlyRent * 12)', '×', ''],
    ['Debt-to-Income (DTI) Ratio Calculator', 'dti-ratio-calculator', 'Calculate monthly Debt-to-Income percentage for loan eligibility checks.', ['dti', 'loan eligibility', 'mortgage', 'finance'], [{ id: 'debt', label: 'Total Monthly EMIs', type: 'number', defaultValue: 35000, prefix: '₹' }, { id: 'income', label: 'Gross Monthly Income', type: 'number', defaultValue: 100000, min: 1, prefix: '₹' }], '(debt / max(1, income)) * 100', '%', ''],
    ['Emergency Fund Target Calculator', 'emergency-fund-calculator', 'Determine your 6-to-12 month emergency cash reserve goal.', ['emergency fund', 'savings', 'personal finance'], [{ id: 'exp', label: 'Monthly Essential Expenses', type: 'number', defaultValue: 45000, prefix: '₹' }, { id: 'months', label: 'Months of Runway', type: 'number', defaultValue: 6, min: 1, max: 24 }], 'exp * months', '', '₹'],
    ['Savings Rate Percentage Calculator', 'savings-rate-calculator', 'Measure monthly savings rate % out of net take-home income.', ['savings rate', 'budget', 'fire', 'finance'], [{ id: 'saved', label: 'Monthly Savings', type: 'number', defaultValue: 30000, prefix: '₹' }, { id: 'income', label: 'Monthly Net Income', type: 'number', defaultValue: 90000, min: 1, prefix: '₹' }], '(saved / max(1, income)) * 100', '%', ''],
    ['Stock Average Price Calculator', 'stock-average-price-calculator', 'Calculate new average buy price after averaging down or up across two stock purchases.', ['stock average', 'shares', 'trading', 'investing'], [{ id: 'q1', label: 'Qty 1', type: 'number', defaultValue: 100 }, { id: 'p1', label: 'Price 1', type: 'number', defaultValue: 250, prefix: '₹' }, { id: 'q2', label: 'Qty 2', type: 'number', defaultValue: 100 }, { id: 'p2', label: 'Price 2', type: 'number', defaultValue: 190, prefix: '₹' }], '(q1 * p1 + q2 * p2) / max(1, q1 + q2)', '', '₹'],
    ['Dividend Yield Calculator', 'dividend-yield-calculator', 'Compute annual dividend yield % from annual dividend per share and share price.', ['dividend', 'stocks', 'yield', 'investing'], [{ id: 'div', label: 'Annual Dividend / Share', type: 'number', defaultValue: 18, prefix: '₹' }, { id: 'price', label: 'Share Price', type: 'number', defaultValue: 450, min: 0.01, prefix: '₹' }], '(div / max(0.01, price)) * 100', '%', ''],
    ['PE Ratio Calculator', 'pe-ratio-calculator', 'Compute Price-to-Earnings (P/E) multiple from stock price and EPS.', ['pe ratio', 'eps', 'valuation', 'stocks'], [{ id: 'price', label: 'Share Price', type: 'number', defaultValue: 1200, prefix: '₹' }, { id: 'eps', label: 'EPS (TTM)', type: 'number', defaultValue: 48, min: 0.01, prefix: '₹' }], 'price / max(0.01, eps)', '×', ''],
    ['Force Calculator (F = m × a)', 'force-ma-calculator', 'Calculate mechanical force in Newtons from mass (kg) and acceleration (m/s²).', ['force', 'newton', 'physics'], [{ id: 'm', label: 'Mass', type: 'number', defaultValue: 50, suffix: 'kg' }, { id: 'a', label: 'Acceleration', type: 'number', defaultValue: 9.81, suffix: 'm/s²' }], 'm * a', 'N', ''],
    ['Density Calculator (ρ = m / V)', 'density-mass-volume-calculator', 'Compute material density from mass and volume.', ['density', 'mass', 'volume', 'physics'], [{ id: 'm', label: 'Mass', type: 'number', defaultValue: 500, suffix: 'g' }, { id: 'v', label: 'Volume', type: 'number', defaultValue: 250, min: 0.001, suffix: 'cm³' }], 'm / max(0.0001, v)', 'g/cm³', ''],
    ['Gravitational Potential Energy (mgh)', 'potential-energy-calculator', 'Calculate gravitational potential energy in Joules.', ['potential energy', 'gravity', 'physics'], [{ id: 'm', label: 'Mass', type: 'number', defaultValue: 10, suffix: 'kg' }, { id: 'h', label: 'Height', type: 'number', defaultValue: 15, suffix: 'm' }], 'm * 9.80665 * h', 'J', ''],
    ['Ideal Gas Law Pressure Estimator (PV = nRT)', 'ideal-gas-pressure-calculator', 'Compute gas pressure in Pascals from moles (n), temperature (K), and volume (m³).', ['ideal gas', 'chemistry', 'physics', 'pressure'], [{ id: 'n', label: 'Moles (n)', type: 'number', defaultValue: 1 }, { id: 't', label: 'Temp (K)', type: 'number', defaultValue: 298.15, suffix: 'K' }, { id: 'v', label: 'Volume', type: 'number', defaultValue: 0.024, min: 0.0001, suffix: 'm³' }], '(n * 8.3144626 * t) / max(0.0001, v)', 'Pa', ''],
    ['Molarity Concentration Calculator', 'molarity-calculator', 'Calculate solution molarity (mol/L) from moles of solute and liters of solution.', ['molarity', 'chemistry', 'concentration'], [{ id: 'moles', label: 'Moles of Solute', type: 'number', defaultValue: 0.5, suffix: 'mol' }, { id: 'liters', label: 'Solution Volume', type: 'number', defaultValue: 2, min: 0.001, suffix: 'L' }], 'moles / max(0.0001, liters)', 'M', ''],
    ['pH from [H+] Concentration Calculator', 'ph-calculator', 'Calculate pH = -log₁₀([H⁺]) from hydrogen ion molarity.', ['ph', 'chemistry', 'acid', 'base'], [{ id: 'h', label: '[H⁺] Concentration (M)', type: 'number', defaultValue: 0.0001, min: 1e-14, max: 10, step: 0.0001 }], '-log(max(1e-14, h))', 'pH', ''],
    ['BMI Imperial (lbs & inches) Calculator', 'bmi-imperial-calculator', 'Compute Body Mass Index using US pounds and inches.', ['bmi', 'imperial', 'pounds', 'inches'], [{ id: 'lbs', label: 'Weight', type: 'number', defaultValue: 155, suffix: 'lb' }, { id: 'inches', label: 'Height', type: 'number', defaultValue: 69, min: 20, suffix: 'in' }], '(703 * lbs) / pow(max(1, inches), 2)', 'BMI', ''],
    ['Calorie Deficit Fat Loss Pace Estimator', 'calorie-deficit-weight-loss', 'Estimate weekly weight loss in kg from daily calorie deficit (7700 kcal ≈ 1 kg).', ['calorie deficit', 'fat loss', 'diet'], [{ id: 'deficit', label: 'Daily Deficit', type: 'number', defaultValue: 500, suffix: 'kcal' }], '(deficit * 7) / 7700', 'kg/week', ''],
    ['Lean Body Mass (Boer Formula) Calculator', 'lean-body-mass-calculator', 'Estimate fat-free lean body mass in kg from weight and height.', ['lean mass', 'lbm', 'fitness'], [{ id: 'w', label: 'Weight', type: 'number', defaultValue: 75, suffix: 'kg' }, { id: 'h', label: 'Height', type: 'number', defaultValue: 178, suffix: 'cm' }], '0.407 * w + 0.267 * h - 19.2', 'kg', ''],
    ['Waist-to-Hip Ratio (WHR) Calculator', 'waist-to-hip-ratio-calculator', 'Compute waist-to-hip ratio from waist and hip circumferences.', ['whr', 'waist', 'hip', 'health'], [{ id: 'waist', label: 'Waist', type: 'number', defaultValue: 82, suffix: 'cm' }, { id: 'hip', label: 'Hip', type: 'number', defaultValue: 96, min: 1, suffix: 'cm' }], 'waist / max(1, hip)', '', ''],
    ['Marathon Finish Time Predictor', 'marathon-finish-time-calculator', 'Predict marathon (42.195 km) finish time in minutes from your target pace (min/km).', ['marathon', 'running', 'pace'], [{ id: 'pace', label: 'Target Pace', type: 'number', defaultValue: 5.2, suffix: 'min/km' }], '42.195 * pace', 'min', ''],
    ['Half Marathon (21.1 km) Finish Predictor', 'half-marathon-time-calculator', 'Predict half-marathon finish time in minutes from target min/km pace.', ['half marathon', 'running', '21k'], [{ id: 'pace', label: 'Target Pace', type: 'number', defaultValue: 5.0, suffix: 'min/km' }], '21.0975 * pace', 'min', ''],
    ['5K Race Time Predictor', '5k-race-time-calculator', 'Calculate 5K finish time in minutes from average pace.', ['5k', 'running', 'pace'], [{ id: 'pace', label: 'Pace', type: 'number', defaultValue: 4.8, suffix: 'min/km' }], '5 * pace', 'min', ''],
    ['10K Race Time Predictor', '10k-race-time-calculator', 'Calculate 10K finish time in minutes from average pace.', ['10k', 'running', 'pace'], [{ id: 'pace', label: 'Pace', type: 'number', defaultValue: 5.0, suffix: 'min/km' }], '10 * pace', 'min', ''],
    ['Caffeine Half-Life Estimator (5h Half-Life)', 'caffeine-half-life-calculator', 'Estimate remaining caffeine in mg after a given number of hours.', ['caffeine', 'coffee', 'sleep', 'health'], [{ id: 'mg', label: 'Caffeine Consumed', type: 'number', defaultValue: 150, suffix: 'mg' }, { id: 'hrs', label: 'Hours Elapsed', type: 'number', defaultValue: 6, suffix: 'hrs' }], 'mg * pow(0.5, hrs / 5)', 'mg', ''],
    ['Screen Aspect Diagonal (Pythagoras) Calculator', 'screen-diagonal-calculator', 'Compute display diagonal inches from width and height inches.', ['screen', 'diagonal', 'tv', 'monitor'], [{ id: 'w', label: 'Width', type: 'number', defaultValue: 24, suffix: 'in' }, { id: 'h', label: 'Height', type: 'number', defaultValue: 13.5, suffix: 'in' }], 'sqrt(w * w + h * h)', 'in', ''],
    ['3D Printing Filament Cost Calculator', '3d-print-cost-calculator', 'Calculate material cost of a 3D print from spool price and grams used.', ['3d print', 'filament', 'pla', 'maker'], [{ id: 'grams', label: 'Print Weight', type: 'number', defaultValue: 85, suffix: 'g' }, { id: 'spoolPrice', label: '1kg Spool Price', type: 'number', defaultValue: 1200, prefix: '₹' }], '(grams / 1000) * spoolPrice', '', '₹'],
    ['Audio Delay Distance Calculator (Sound Speed)', 'audio-delay-ms-calculator', 'Compute acoustic delay in milliseconds for speaker distance in meters.', ['audio', 'delay', 'sound', 'ms'], [{ id: 'meters', label: 'Distance', type: 'number', defaultValue: 17, suffix: 'm' }], '(meters / 343) * 1000', 'ms', ''],
    ['Download Time Estimator', 'download-time-calculator', 'Estimate file download time in seconds from file size (MB) and internet speed (Mbps).', ['download time', 'mbps', 'bandwidth', 'file'], [{ id: 'mb', label: 'File Size', type: 'number', defaultValue: 1000, suffix: 'MB' }, { id: 'mbps', label: 'Speed', type: 'number', defaultValue: 100, min: 0.1, suffix: 'Mbps' }], '(mb * 8) / max(0.01, mbps)', 'sec', ''],
    ['Video File Size Estimator (Mbps × Minutes)', 'video-recording-size-calculator', 'Estimate recorded video size in GB from bitrate (Mbps) and duration (minutes).', ['video size', 'bitrate', 'camera', 'storage'], [{ id: 'mbps', label: 'Bitrate', type: 'number', defaultValue: 50, suffix: 'Mbps' }, { id: 'mins', label: 'Duration', type: 'number', defaultValue: 30, suffix: 'min' }], '(mbps * mins * 60) / 8000', 'GB', ''],
    ['Data Transfer Monthly Bandwidth Estimator', 'monthly-bandwidth-calculator', 'Calculate total monthly bandwidth (GB) from daily active users and page weight (MB).', ['bandwidth', 'cdn', 'hosting', 'web'], [{ id: 'users', label: 'Daily Pageviews', type: 'number', defaultValue: 5000 }, { id: 'mb', label: 'Avg Page Size', type: 'number', defaultValue: 1.5, suffix: 'MB' }], '(users * mb * 30) / 1000', 'GB/month', ''],
    ['Probability Single Event Calculator', 'probability-calculator', 'Compute event probability % and odds from favorable outcomes and total outcomes.', ['probability', 'odds', 'math'], [{ id: 'fav', label: 'Favorable Outcomes', type: 'number', defaultValue: 3 }, { id: 'total', label: 'Total Outcomes', type: 'number', defaultValue: 10, min: 1 }], '(fav / max(1, total)) * 100', '%', ''],
    ['Compound Probability (Independent Events)', 'independent-probability-calculator', 'Compute P(A and B) % for two independent events.', ['probability', 'independent', 'math'], [{ id: 'pA', label: 'Event A %', type: 'number', defaultValue: 50, suffix: '%' }, { id: 'pB', label: 'Event B %', type: 'number', defaultValue: 50, suffix: '%' }], '((pA / 100) * (pB / 100)) * 100', '%', ''],
    ['Simple Payback Period Calculator', 'payback-period-calculator', 'Compute investment payback period in years from initial cost and annual cash inflow.', ['payback', 'finance', 'roi', 'business'], [{ id: 'cost', label: 'Initial Investment', type: 'number', defaultValue: 500000, prefix: '₹' }, { id: 'inflow', label: 'Annual Cash Inflow', type: 'number', defaultValue: 125000, min: 1, prefix: '₹' }], 'cost / max(1, inflow)', 'years', ''],
    ['Working Capital Calculator', 'working-capital-calculator', 'Compute net working capital from current assets and current liabilities.', ['working capital', 'accounting', 'business'], [{ id: 'assets', label: 'Current Assets', type: 'number', defaultValue: 500000, prefix: '₹' }, { id: 'liab', label: 'Current Liabilities', type: 'number', defaultValue: 300000, prefix: '₹' }], 'assets - liab', '', '₹'],
    ['Current Ratio (Liquidity) Calculator', 'current-ratio-calculator', 'Compute accounting Current Ratio = Current Assets / Current Liabilities.', ['current ratio', 'liquidity', 'accounting'], [{ id: 'assets', label: 'Current Assets', type: 'number', defaultValue: 500000, prefix: '₹' }, { id: 'liab', label: 'Current Liabilities', type: 'number', defaultValue: 250000, min: 1, prefix: '₹' }], 'assets / max(1, liab)', '×', ''],
    ['Debt-to-Equity Ratio Calculator', 'debt-to-equity-calculator', 'Calculate corporate Debt-to-Equity leverage ratio.', ['debt to equity', 'leverage', 'finance'], [{ id: 'debt', label: 'Total Debt', type: 'number', defaultValue: 400000, prefix: '₹' }, { id: 'eq', label: 'Shareholder Equity', type: 'number', defaultValue: 800000, min: 1, prefix: '₹' }], 'debt / max(1, eq)', '×', ''],
    ['EBITDA Margin Calculator', 'ebitda-margin-calculator', 'Compute EBITDA margin percentage from EBITDA and total revenue.', ['ebitda', 'margin', 'finance', 'business'], [{ id: 'ebitda', label: 'EBITDA', type: 'number', defaultValue: 250000, prefix: '$' }, { id: 'rev', label: 'Revenue', type: 'number', defaultValue: 1000000, min: 1, prefix: '$' }], '(ebitda / max(1, rev)) * 100', '%', ''],
    ['Inventory Turnover Days (DIO) Calculator', 'inventory-days-calculator', 'Compute Days Inventory Outstanding from inventory value and annual COGS.', ['inventory', 'dio', 'supply chain', 'business'], [{ id: 'inv', label: 'Average Inventory', type: 'number', defaultValue: 150000, prefix: '$' }, { id: 'cogs', label: 'Annual COGS', type: 'number', defaultValue: 900000, min: 1, prefix: '$' }], '(inv / max(1, cogs)) * 365', 'days', ''],
    ['Runway Months (Startup Cash Burn) Calculator', 'startup-runway-calculator', 'Calculate how many months of cash runway remain from cash balance and net monthly burn.', ['runway', 'burn rate', 'startup', 'finance'], [{ id: 'cash', label: 'Cash in Bank', type: 'number', defaultValue: 500000, prefix: '$' }, { id: 'burn', label: 'Monthly Net Burn', type: 'number', defaultValue: 25000, min: 1, prefix: '$' }], 'cash / max(1, burn)', 'months', ''],
    ['Paint Coverage & Cans Estimator', 'paint-coverage-calculator', 'Estimate liters of wall paint required from wall area (sq ft) and coats.', ['paint', 'home improvement', 'area'], [{ id: 'sqft', label: 'Wall Area', type: 'number', defaultValue: 1000, suffix: 'sq ft' }, { id: 'coats', label: 'Coats', type: 'number', defaultValue: 2, min: 1 }], '(sqft * coats) / 110', 'Liters', ''],
    ['Tile Quantity Estimator (with 10% Waste)', 'tile-quantity-calculator', 'Calculate number of floor tiles needed for a room including 10% cutting waste.', ['tiles', 'flooring', 'construction'], [{ id: 'roomSqft', label: 'Room Area', type: 'number', defaultValue: 200, suffix: 'sq ft' }, { id: 'tileSqft', label: 'Area per Tile', type: 'number', defaultValue: 4, min: 0.1, suffix: 'sq ft' }], 'ceil((roomSqft / max(0.1, tileSqft)) * 1.1)', 'tiles', ''],
    ['AC Tonnage Room Size Estimator', 'ac-tonnage-calculator', 'Estimate recommended Air Conditioner tonnage from room area in square feet.', ['ac', 'air conditioner', 'tonnage', 'home'], [{ id: 'sqft', label: 'Room Area', type: 'number', defaultValue: 180, suffix: 'sq ft' }], 'sqft / 120', 'Tons', ''],
    ['UPS / Inverter Battery Backup Calculator', 'ups-backup-time-calculator', 'Estimate inverter/UPS backup hours from battery Ah, voltage, and connected load watts.', ['ups', 'inverter', 'battery', 'backup'], [{ id: 'ah', label: 'Battery Capacity', type: 'number', defaultValue: 150, suffix: 'Ah' }, { id: 'v', label: 'Battery Voltage', type: 'number', defaultValue: 12, suffix: 'V' }, { id: 'load', label: 'Load Power', type: 'number', defaultValue: 300, min: 1, suffix: 'W' }], '(ah * v * 0.8) / max(1, load)', 'hours', ''],
    ['Cloud Server Monthly Cost Estimator', 'cloud-server-cost-calculator', 'Compute monthly cloud VM cost from hourly instance price ($/hr) × 730 hours.', ['cloud', 'aws', 'server', 'devops'], [{ id: 'hourly', label: 'Hourly Rate', type: 'number', defaultValue: 0.096, step: 0.005, prefix: '$' }, { id: 'nodes', label: 'Instances', type: 'number', defaultValue: 2, min: 1 }], 'hourly * 730 * nodes', '', '$']
  ];

  for (const [name, slug, description, tags, fields, expr, unit, prefix] of additionalCalcConfigs) {
    tools.push(
      customCalc({
        id: slug,
        name,
        slug,
        description,
        tags,
        aliases: [name.toLowerCase()],
        icon: 'Calculator',
        fields,
        customTitle: name.replace(' Calculator', '').replace(' Estimator', ''),
        customExpression: expr,
        customUnit: unit,
        customPrefix: prefix
      })
    );
  }

  return tools;
}

/* -------------------------------------------------------------------------- */
/* 3. TEXT TOOLS (85+ tools)                                                  */
/* -------------------------------------------------------------------------- */
function buildTextTools() {
  const tools = [
    // 5 existing Phase 3 tools (exact IDs & slugs preserved)
    makeTool({
      id: 'word-character-counter',
      name: 'Word & Character Counter',
      slug: 'word-character-counter',
      category: 'text',
      engine: 'text',
      description: 'Count words, characters, characters without spaces, sentences, paragraphs, and estimated reading time in real time.',
      tags: ['word counter', 'character count', 'reading time', 'writing', 'text stats'],
      aliases: ['letter counter', 'word count', 'char counter', 'essay counter'],
      icon: 'FileText',
      popular: true,
      config: {
        mode: 'word-counter',
        defaultInput: 'ForgeKit runs 100% in your browser.\n\nPaste any draft, article, or snippet here to see live word, character, sentence, and reading time metrics.'
      }
    }),
    makeTool({
      id: 'case-converter',
      name: 'Case Converter',
      slug: 'case-converter',
      category: 'text',
      engine: 'text',
      description: 'Convert text cleanly between camelCase, PascalCase, snake_case, kebab-case, Title Case, Sentence case, UPPERCASE, and lowercase.',
      tags: ['case', 'camelcase', 'snakecase', 'kebabcase', 'uppercase', 'lowercase', 'title case'],
      aliases: ['text case', 'camel to snake', 'title case converter', 'caps converter'],
      icon: 'CaseSensitive',
      config: {
        mode: 'case-converter',
        defaultCase: 'camel',
        defaultInput: 'forge_kit_liquid_glass_design_system'
      }
    }),
    makeTool({
      id: 'text-diff-checker',
      name: 'Text Diff Checker',
      slug: 'text-diff-checker',
      category: 'text',
      engine: 'text',
      description: 'Compare two blocks of text or code line-by-line with color-coded added, removed, and unchanged highlights.',
      tags: ['diff', 'compare', 'text diff', 'merge', 'changes', 'line diff'],
      aliases: ['compare text', 'diff tool', 'string diff', 'file diff'],
      icon: 'GitCompare',
      config: {
        mode: 'text-diff',
        defaultInput: 'ForgeKit Phase 1\nLiquid Glass UI\n2 Starter Tools\nClient-side PWA',
        defaultSecondaryInput: 'ForgeKit Phase 5\nLiquid Glass UI\n525+ Browser Tools\nClient-side PWA\nZero Backend'
      }
    }),
    makeTool({
      id: 'duplicate-line-remover',
      name: 'Duplicate Line Remover & Sorter',
      slug: 'duplicate-line-remover',
      category: 'text',
      engine: 'text',
      description: 'Remove duplicate lines, trim whitespace, skip empty lines, and sort lists alphabetically (A–Z or Z–A).',
      tags: ['dedupe', 'duplicate', 'sort lines', 'unique lines', 'list cleaner', 'alphabetize'],
      aliases: ['remove duplicates', 'line sorter', 'unique lines', 'sort A-Z'],
      icon: 'ListFilter',
      config: {
        mode: 'dedupe-sort',
        defaultInput: 'banana\napple\nbanana\ncherry\n  apple  \n\ndate'
      }
    }),
    makeTool({
      id: 'slug-generator',
      name: 'Slug Generator (Slugify)',
      slug: 'slug-generator',
      category: 'text',
      engine: 'text',
      description: 'Turn any headline, title, or accented phrase into a clean URL-safe slug with customizable hyphen or underscore separators.',
      tags: ['slug', 'slugify', 'url', 'seo', 'permalink', 'kebab'],
      aliases: ['url slug', 'permalink generator', 'seo slug', 'slugify text'],
      icon: 'Link2',
      config: {
        mode: 'slugify',
        defaultSeparator: '-',
        defaultInput: 'Café & Crème: 500+ Browser Tools in ForgeKit!'
      }
    })
  ];

  // Case converter presets
  const casePresets = [
    ['UPPERCASE Text Converter', 'uppercase-converter', 'upper', 'convert this text to uppercase'],
    ['lowercase Text Converter', 'lowercase-converter', 'lower', 'CONVERT THIS TEXT TO LOWERCASE'],
    ['Title Case Converter', 'title-case-converter', 'title', 'the quick brown fox jumps over the lazy dog'],
    ['Sentence case Converter', 'sentence-case-converter', 'sentence', 'FIRST SENTENCE HERE. SECOND SENTENCE HERE!'],
    ['camelCase Converter', 'camel-case-converter', 'camel', 'user_profile_settings_modal'],
    ['PascalCase Converter', 'pascal-case-converter', 'pascal', 'user_profile_settings_modal'],
    ['snake_case Converter', 'snake-case-converter', 'snake', 'userProfileSettingsModal'],
    ['kebab-case Converter', 'kebab-case-converter', 'kebab', 'User Profile Settings Modal']
  ];
  for (const [name, slug, style, sample] of casePresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'text',
        engine: 'text',
        description: `Transform strings into ${style} format instantaneously in your browser.`,
        tags: ['case converter', style, 'text transform'],
        aliases: [name.toLowerCase()],
        icon: 'CaseSensitive',
        config: { mode: 'case-converter', defaultCase: style, defaultInput: sample }
      })
    );
  }

  // Word counter & length presets
  const counterPresets = [
    ['Reading Time Calculator', 'reading-time-calculator', 'Estimate reading time at 200 WPM along with word and paragraph counts.'],
    ['Speaking Time Estimator', 'speaking-time-estimator', 'Check speech length, sentence count, and word count for presentations.'],
    ['Sentence Counter', 'sentence-counter', 'Count sentences, paragraphs, and words in essays or articles.'],
    ['Paragraph Counter', 'paragraph-counter', 'Analyze paragraph count, word density, and line count.'],
    ['Character Counter (No Spaces)', 'character-counter-no-spaces', 'Measure exact characters with and without whitespace.'],
    ['X / Twitter Post Character Counter', 'twitter-character-counter', 'Check character limits for X (Twitter) posts and threads.'],
    ['Instagram Bio & Caption Counter', 'instagram-caption-counter', 'Measure character count and line breaks for Instagram captions.'],
    ['SEO Meta Description Length Checker', 'meta-description-length-checker', 'Validate 150–160 character SEO meta descriptions in real time.'],
    ['SEO Title Tag Length Checker', 'seo-title-length-checker', 'Check 50–60 character SEO title tags and word count.'],
    ['Essay & Blog Word Counter', 'essay-word-counter', 'Track essay word counts, sentences, and reading time privately.'],
    ['LinkedIn Post Character Counter', 'linkedin-post-counter', 'Track LinkedIn post length, paragraphs, and readability stats.'],
    ['YouTube Description Counter', 'youtube-description-counter', 'Verify character and word counts for YouTube video descriptions.'],
    ['SMS Segment Character Counter', 'sms-character-counter', 'Check 160-character SMS message lengths without spaces or line breaks.']
  ];
  for (const [name, slug, description] of counterPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'text',
        engine: 'text',
        description,
        tags: ['word counter', 'character count', 'writing', 'seo'],
        aliases: [name.toLowerCase()],
        icon: 'FileText',
        config: {
          mode: 'word-counter',
          defaultInput: 'Craft concise, readable copy right in your browser with ForgeKit.'
        }
      })
    );
  }

  // Dedupe & sort presets
  const listPresets = [
    ['Sort Lines Alphabetically (A–Z)', 'sort-lines-az', false, 'asc', true, true],
    ['Sort Lines Reverse (Z–A)', 'sort-lines-za', false, 'desc', true, true],
    ['Remove Empty Lines', 'remove-empty-lines', false, 'none', true, true],
    ['Trim Leading & Trailing Whitespace', 'trim-lines-tool', false, 'none', true, false],
    ['Deduplicate Lines (Preserve Order)', 'dedupe-preserve-order', true, 'none', true, true],
    ['Unique Email List Cleaner', 'unique-email-list-cleaner', true, 'asc', true, true],
    ['Unique Keyword & Tag Sorter', 'unique-keyword-sorter', true, 'asc', true, true],
    ['Sort Import Statements A–Z', 'sort-imports-az', true, 'asc', true, true],
    ['Unique URL List Deduplicator', 'unique-url-deduplicator', true, 'asc', true, true],
    ['Dedupe & Sort CSV Lines', 'dedupe-csv-lines', true, 'asc', true, true]
  ];
  for (const [name, slug, dedupe, sort, trim, remEmpty] of listPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'text',
        engine: 'text',
        description: `${name} cleanly in your browser with customizable trim and empty-line rules.`,
        tags: ['sort', 'dedupe', 'lines', 'list'],
        aliases: [name.toLowerCase()],
        icon: 'ListFilter',
        config: {
          mode: 'dedupe-sort',
          defaultDedupe: dedupe,
          defaultSort: sort,
          defaultTrim: trim,
          defaultRemoveEmpty: remEmpty,
          defaultInput: 'zeta\nalpha\n\nbeta\nalpha\ngamma'
        }
      })
    );
  }

  // Diff presets
  const diffPresets = [
    ['Compare Code Snippets (Diff)', 'compare-code-snippets'],
    ['Compare JSON Configs (Diff)', 'compare-json-configs'],
    ['Compare .env Files (Diff)', 'compare-env-files'],
    ['Compare Article Drafts (Diff)', 'compare-article-drafts'],
    ['Compare Prompt Versions (Diff)', 'compare-prompt-versions'],
    ['Compare CSV Lists (Diff)', 'compare-csv-lists']
  ];
  for (const [name, slug] of diffPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'text',
        engine: 'text',
        description: `${name} line-by-line with added, removed, and unchanged highlights.`,
        tags: ['diff', 'compare', 'text diff'],
        aliases: [name.toLowerCase()],
        icon: 'GitCompare',
        config: {
          mode: 'text-diff',
          defaultInput: 'PORT=3000\nNODE_ENV=development\nDEBUG=true',
          defaultSecondaryInput: 'PORT=8080\nNODE_ENV=production\nLOG_LEVEL=info'
        }
      })
    );
  }

  // Find & replace presets
  const replacePresets = [
    ['Find & Replace Text', 'find-and-replace-text', '', '', false, false],
    ['Regex Find & Replace', 'regex-find-and-replace', '\\d+', '#', true, false],
    ['Case-Insensitive Find & Replace', 'case-insensitive-find-replace', 'foo', 'bar', false, true],
    ['Comma to Newline Converter', 'comma-to-newline-converter', ',\\s*', '\n', true, false],
    ['Newline to Comma Converter', 'newline-to-comma-converter', '\\r?\\n+', ', ', true, false],
    ['Space to Underscore Replacer', 'space-to-underscore-replacer', ' ', '_', false, false],
    ['Tab to 2 Spaces Converter', 'tab-to-spaces-converter', '\\t', '  ', true, false],
    ['Strip All Digits from Text', 'strip-digits-from-text', '\\d+', '', true, false],
    ['Strip Punctuation from Text', 'strip-punctuation-from-text', '[.,!?;:"\'()\\[\\]{}]', '', true, false],
    ['Normalize Line Breaks to Spaces', 'newlines-to-spaces-converter', '\\r?\\n+', ' ', true, false]
  ];
  for (const [name, slug, find, rep, rx, ci] of replacePresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'text',
        engine: 'text',
        description: `${name} instantaneously using literal or regular expression matching.`,
        tags: ['find replace', 'regex', 'text transform'],
        aliases: [name.toLowerCase()],
        icon: 'Type',
        config: {
          mode: 'find-replace',
          defaultFind: find,
          defaultReplace: rep,
          defaultUseRegex: rx,
          defaultCaseInsensitive: ci,
          defaultInput: 'alpha, beta, gamma\n123 test Foo bar'
        }
      })
    );
  }

  // Additional text modes (Line numbers, whitespace, invisible, repeat, csv->md, markdown->html, strip html, extract, reverse, palindrome, lorem, slugify)
  const extraTextTools = [
    ['Add Line Numbers to Text', 'line-numbering-tool', 'line-numbers', { defaultInput: 'First line\nSecond line\nThird line' }],
    ['Remove Extra Spaces & Blank Lines', 'remove-extra-spaces', 'whitespace-clean', { defaultInput: 'Too    many    spaces   here.\n\n\n\nClean   output!' }],
    ['Invisible & Zero-Width Character Remover', 'invisible-character-remover', 'invisible-clean', { defaultInput: 'Hello\u200BWorld\uFEFF!' }],
    ['Zero-Width Space Detector & Cleaner', 'zero-width-space-cleaner', 'invisible-clean', { defaultInput: 'Paste\u200Btext\u200Dhere' }],
    ['Text Repeater (Repeat N Times)', 'text-repeater', 'text-repeat', { defaultRepeatCount: 5, defaultInput: 'ForgeKit!' }],
    ['String Multiplier (10× Repeater)', 'repeat-string-10x', 'text-repeat', { defaultRepeatCount: 10, defaultInput: 'Sample line' }],
    ['CSV to Markdown Table Converter', 'csv-to-markdown-table', 'csv-to-markdown', { defaultInput: 'Tool,Category,Status\nLength Converter,Converters,Live\nEMI Calculator,Calculators,Live' }],
    ['Markdown to HTML Converter', 'markdown-to-html', 'markdown-html', { defaultInput: '# ForgeKit\n\nBuild **fast** utilities in `TypeScript`.\n\n- Zero backend\n- Liquid Glass UI' }],
    ['Strip HTML Tags (HTML to Plain Text)', 'strip-html-tags', 'strip-html', { defaultInput: '<h1>Hello</h1><p>Welcome to <strong>ForgeKit</strong> &amp; browser tools.</p>' }],
    ['Extract Email Addresses from Text', 'extract-emails-from-text', 'extract', { defaultExtractKind: 'emails', defaultInput: 'Contact hello@forgekit.dev or support@example.org for info.' }],
    ['Extract URLs / Links from Text', 'extract-urls-from-text', 'extract', { defaultExtractKind: 'urls', defaultInput: 'Visit https://forgekit.dev and https://vercel.com for docs.' }],
    ['Extract Numbers from Text', 'extract-numbers-from-text', 'extract', { defaultExtractKind: 'numbers', defaultInput: 'Order #4021 total $129.50 with 3 items and -5 discount.' }],
    ['Reverse Text (Characters)', 'reverse-text-characters', 'reverse', { defaultReverseBy: 'chars', defaultInput: 'ForgeKit' }],
    ['Reverse Word Order', 'reverse-word-order', 'reverse', { defaultReverseBy: 'words', defaultInput: 'forged in your browser' }],
    ['Reverse Line Order', 'reverse-lines-order', 'reverse', { defaultReverseBy: 'lines', defaultInput: 'Line 1\nLine 2\nLine 3' }],
    ['Palindrome Checker', 'palindrome-checker', 'palindrome', { defaultInput: 'A man, a plan, a canal: Panama!' }],
    ['Lorem Ipsum Generator (Paragraphs)', 'lorem-ipsum-paragraphs', 'lorem-ipsum', { defaultLoremUnit: 'paragraphs', defaultLoremCount: 3 }],
    ['Lorem Ipsum Generator (Words)', 'lorem-ipsum-words', 'lorem-ipsum', { defaultLoremUnit: 'words', defaultLoremCount: 50 }],
    ['Lorem Ipsum Generator (Sentences)', 'lorem-ipsum-sentences', 'lorem-ipsum', { defaultLoremUnit: 'sentences', defaultLoremCount: 5 }],
    ['Underscore Slug Generator', 'underscore-slug-generator', 'slugify', { defaultSeparator: '_', defaultInput: 'My Python Module Name' }],
    ['URL Permalink Slugifier', 'url-permalink-slugifier', 'slugify', { defaultSeparator: '-', defaultInput: '10 Tips for Faster Web Apps in 2026' }],
    ['Clean Pasted PDF Text Whitespace', 'clean-pasted-pdf-text', 'whitespace-clean', { defaultInput: 'Line   with   extra   spaces\n\n\n\nand gaps.' }],
    ['Prefix Numbers to Prompt Steps', 'number-prompt-steps', 'line-numbers', { defaultInput: 'Analyze requirements\nImplement logic\nRun Vitest suite' }],
    ['Markdown List to HTML Converter', 'markdown-list-to-html', 'markdown-html', { defaultInput: '- Item One\n- Item Two\n- Item Three' }],
    ['Clean AI Chat Invisible Characters', 'clean-ai-invisible-chars', 'invisible-clean', { defaultInput: 'Copy\u200Bpaste\u200Ctext' }],
    ['TSV/CSV Table to GitHub Markdown', 'github-markdown-table-generator', 'csv-to-markdown', { defaultInput: 'Name,Role,Type\nConversion,Engine,Lazy\nFormula,Engine,Lazy' }],
    ['Extract Phone & Numeric IDs', 'extract-numeric-ids', 'extract', { defaultExtractKind: 'numbers', defaultInput: 'IDs: 1001, 1042, 2099' }],
    ['Blog Post Slug Converter', 'blog-post-slug-converter', 'slugify', { defaultSeparator: '-', defaultInput: 'Getting Started with Liquid Glass CSS' }],
    ['SQL Table Header to Markdown', 'sql-result-to-markdown', 'csv-to-markdown', { defaultInput: 'id,username,plan\n1,asha,pro\n2,dev,free' }],
    ['HTML Email Body to Plain Text', 'html-to-plain-text', 'strip-html', { defaultInput: '<div>Hi there, <a href="#">click here</a>!</div>' }],
    ['Generate 100 Lorem Ipsum Words', 'lorem-ipsum-100-words', 'lorem-ipsum', { defaultLoremUnit: 'words', defaultLoremCount: 100 }],
    ['Generate 5 Lorem Ipsum Paragraphs', 'lorem-ipsum-5-paragraphs', 'lorem-ipsum', { defaultLoremUnit: 'paragraphs', defaultLoremCount: 5 }],
    ['Mirror String Backwards', 'mirror-string-backwards', 'reverse', { defaultReverseBy: 'chars', defaultInput: 'mirror text' }],
    ['Sort Shopping List Alphabetically', 'sort-shopping-list', 'dedupe-sort', { defaultDedupe: true, defaultSort: 'asc', defaultInput: 'milk\neggs\nbread\nmilk\napples' }],
    ['Normalize Whitespace in JSON/Logs', 'normalize-log-whitespace', 'whitespace-clean', { defaultInput: 'INFO    2026-12-12    Service   Started' }],
    ['Repeat Test Payload 20x', 'repeat-test-payload-20x', 'text-repeat', { defaultRepeatCount: 20, defaultInput: 'test_payload_row' }],
    ['Extract All Web Links', 'extract-web-links', 'extract', { defaultExtractKind: 'urls', defaultInput: 'Docs: https://vite.dev and https://react.dev' }],
    ['Number Lines in Code Snippet', 'number-code-lines', 'line-numbers', { defaultInput: 'const a = 1;\nconst b = 2;\nconsole.log(a + b);' }]
  ];

  for (const [name, slug, mode, cfg] of extraTextTools) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'text',
        engine: 'text',
        description: `${name} 100% privately in your browser with live stats and one-click copy.`,
        tags: ['text', mode, 'writing'],
        aliases: [name.toLowerCase()],
        icon: 'Type',
        config: { mode, ...cfg }
      })
    );
  }

  return tools;
}

/* -------------------------------------------------------------------------- */
/* 4. DEVELOPER TOOLS (80+ tools)                                             */
/* -------------------------------------------------------------------------- */
function buildDeveloperTools() {
  const tools = [
    // 5 existing Phase 3 tools (exact IDs & slugs preserved)
    makeTool({
      id: 'json-formatter-validator',
      name: 'JSON Formatter & Validator',
      slug: 'json-formatter-validator',
      category: 'developer',
      engine: 'codec',
      description: 'Pretty-print, minify, and validate JSON payloads with line/column syntax error reporting and byte size metrics.',
      tags: ['json', 'formatter', 'validator', 'minify', 'pretty print', 'lint'],
      aliases: ['json beautifier', 'json lint', 'json minifier', 'format json'],
      icon: 'Braces',
      popular: true,
      config: {
        mode: 'json-format',
        defaultInput: '{"app":"ForgeKit","phase":5,"clientSide":true,"engines":["conversion","formula","text","codec","date-utility","canvas-pdf","visual"]}'
      }
    }),
    makeTool({
      id: 'base64-encoder-decoder',
      name: 'Base64 Encoder / Decoder',
      slug: 'base64-encoder-decoder',
      category: 'developer',
      engine: 'codec',
      description: 'Encode and decode UTF-8 text safely to and from Base64, including Unicode and emoji characters.',
      tags: ['base64', 'encode', 'decode', 'utf8', 'btoa', 'atob'],
      aliases: ['b64 encode', 'b64 decode', 'base64 converter', 'utf8 base64'],
      icon: 'Binary',
      config: {
        mode: 'base64',
        defaultInput: 'ForgeKit — 100% browser utilities 🚀'
      }
    }),
    makeTool({
      id: 'jwt-decoder',
      name: 'JWT Decoder',
      slug: 'jwt-decoder',
      category: 'developer',
      engine: 'codec',
      description: 'Inspect JSON Web Token (JWT) header, payload claims, and expiration status locally without sending tokens to any server.',
      tags: ['jwt', 'json web token', 'auth', 'token', 'claims', 'decode'],
      aliases: ['jwt parser', 'decode jwt', 'bearer token decoder', 'jwt inspector'],
      icon: 'KeyRound',
      config: {
        mode: 'jwt-decode',
        defaultInput: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmb3JnZWtpdC11c2VyIiwibmFtZSI6IkZvcmdlS2l0IERldmVsb3BlciIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyMDAwMDAwMDAwfQ.signature_placeholder'
      }
    }),
    makeTool({
      id: 'regex-tester',
      name: 'Regex Tester',
      slug: 'regex-tester',
      category: 'developer',
      engine: 'codec',
      description: 'Test regular expressions with live highlighted matches, flag toggles (g, i, m, s), and capture group extraction.',
      tags: ['regex', 'regexp', 'pattern', 'match', 'capture groups', 'developer'],
      aliases: ['regular expression tester', 'regex101', 'regex matcher'],
      icon: 'Regex',
      config: {
        mode: 'regex-tester',
        defaultPattern: '(\\b[A-Za-z]+)-(\\d+)',
        defaultFlags: 'g',
        defaultInput: 'Tickets: FK-101, FK-204, and UI-42 are scheduled for release.'
      }
    }),
    makeTool({
      id: 'uuid-v4-generator',
      name: 'UUID v4 Generator',
      slug: 'uuid-v4-generator',
      category: 'developer',
      engine: 'codec',
      description: 'Generate cryptographically random RFC 4122 UUID v4 identifiers in bulk with uppercase and hyphen toggles.',
      tags: ['uuid', 'guid', 'uuidv4', 'random id', 'crypto', 'generator'],
      aliases: ['guid generator', 'uuid generator', 'random uuid'],
      icon: 'Fingerprint',
      config: {
        mode: 'uuid-generator',
        defaultCount: 6
      }
    })
  ];

  // JSON presets
  const jsonPresets = [
    ['JSON Minifier & Compactor', 'json-minifier', 'minify', '{\n  "name": "ForgeKit",\n  "version": "1.0.0"\n}'],
    ['JSON Syntax Validator', 'json-validator', 'validate', '{"valid": true, "items": [1, 2, 3]}'],
    ['JSON Pretty Printer (Beautifier)', 'json-pretty-printer', 'pretty', '{"a":1,"b":{"c":2,"d":[3,4]}}'],
    ['package.json Formatter', 'package-json-formatter', 'pretty', '{"name":"my-app","private":true,"scripts":{"dev":"vite","build":"vite build"}}'],
    ['tsconfig.json Validator', 'tsconfig-json-validator', 'validate', '{"compilerOptions":{"target":"ES2020","strict":true}}'],
    ['API JSON Payload Formatter', 'api-payload-formatter', 'pretty', '{"status":200,"data":{"userId":42,"role":"admin"}}'],
    ['GeoJSON Formatter & Validator', 'geojson-formatter', 'pretty', '{"type":"Point","coordinates":[77.5946,12.9716]}'],
    ['Webhook JSON Body Minifier', 'webhook-json-minifier', 'minify', '{\n  "event": "invoice.paid",\n  "id": "evt_123"\n}']
  ];
  for (const [name, slug, action, input] of jsonPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'developer',
        engine: 'codec',
        description: `${name} running locally in your browser with line and column syntax checking.`,
        tags: ['json', action, 'developer'],
        aliases: [name.toLowerCase()],
        icon: 'Braces',
        config: { mode: 'json-format', defaultAction: action, defaultInput: input }
      })
    );
  }

  // Base64 & URL presets
  const codecPresets = [
    ['Base64 Encoder (UTF-8)', 'base64-encoder', 'base64', 'encode', 'Hello ForgeKit!'],
    ['Base64 Decoder (UTF-8)', 'base64-decoder', 'base64', 'decode', 'Rm9yZ2VLaXQ='],
    ['Basic Auth Header Base64 Encoder', 'basic-auth-base64', 'base64', 'encode', 'username:password'],
    ['Kubernetes Secret Base64 Encoder', 'k8s-secret-base64', 'base64', 'encode', 'super-secret-api-key'],
    ['URL Encoder (encodeURIComponent)', 'url-encoder', 'url-codec', 'encode', 'https://forgekit.dev/?q=liquid glass&phase=5'],
    ['URL Decoder (decodeURIComponent)', 'url-decoder', 'url-codec', 'decode', 'https%3A%2F%2Fforgekit.dev%2F%3Fq%3Dliquid%20glass'],
    ['OAuth Redirect URI Decoder', 'oauth-redirect-decoder', 'url-codec', 'decode', 'https%3A%2F%2Fapp.example.com%2Fcallback%3Fcode%3Dxyz'],
    ['HTML Entity Encoder (Escape)', 'html-escape-encoder', 'html-escape', 'encode', '<script>alert("ForgeKit & Co.")</script>'],
    ['HTML Entity Decoder (Unescape)', 'html-unescape-decoder', 'html-escape', 'decode', '&lt;div class=&quot;glass&quot;&gt;ForgeKit &amp; UI&lt;/div&gt;'],
    ['XML Special Character Escaper', 'xml-entity-escaper', 'html-escape', 'encode', '<item name="A & B" />'],
    ['CSV to JSON Converter', 'csv-to-json-converter', 'csv-json', 'encode', 'name,category,status\nLength Converter,converters,live\nEMI Calculator,calculators,live'],
    ['JSON Array to CSV Converter', 'json-to-csv-converter', 'csv-json', 'decode', '[{"name":"Length Converter","status":"live"},{"name":"EMI Calculator","status":"live"}]']
  ];
  for (const [name, slug, mode, direction, input] of codecPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'developer',
        engine: 'codec',
        description: `${name} running 100% locally in your browser.`,
        tags: ['developer', mode, direction],
        aliases: [name.toLowerCase()],
        icon: 'Binary',
        config: { mode, defaultDirection: direction, defaultInput: input }
      })
    );
  }

  // Regex presets
  const regexPresets = [
    ['Email Regex Tester', 'email-regex-tester', '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}', 'g', 'Emails: dev@forgekit.dev, invalid@test, team@example.org'],
    ['URL Regex Tester', 'url-regex-tester', 'https?:\\/\\/[^\\s]+', 'g', 'Links: https://forgekit.dev and http://localhost:5173'],
    ['Phone Number Regex Tester', 'phone-regex-tester', '\\+?\\d{1,3}[-.\\s]?\\(?\\d{3}\\)?[-.\\s]?\\d{3}[-.\\s]?\\d{4}', 'g', 'Call +1-415-555-0199 or 987-654-3210'],
    ['IPv4 Address Regex Tester', 'ipv4-regex-tester', '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', 'g', 'Hosts: 192.168.1.1, 10.0.0.42, and 127.0.0.1'],
    ['Hex Color Regex Tester', 'hex-color-regex-tester', '#(?:[0-9a-fA-F]{3}){1,2}\\b', 'g', 'Colors: #38bdf8, #a855f7, #f472b6, #fff'],
    ['Semver Regex Tester', 'semver-regex-tester', '\\bv?\\d+\\.\\d+\\.\\d+(?:-[0-9A-Za-z.-]+)?\\b', 'g', 'Versions: v1.0.0, 2.4.1-beta.1, 18.3.1'],
    ['UUID Regex Tester', 'uuid-regex-tester', '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', 'gi', 'ID: 550e8400-e29b-41d4-a716-446655440000'],
    ['ISO Date (YYYY-MM-DD) Regex Tester', 'iso-date-regex-tester', '\\b\\d{4}-\\d{2}-\\d{2}\\b', 'g', 'Dates: 2026-12-12, 2027-01-01'],
    ['Slug Regex Tester', 'slug-regex-tester', '^[a-z0-9]+(?:-[a-z0-9]+)*$', 'gm', 'length-converter\nemi-calculator\nInvalid_Slug'],
    ['JWT Format Regex Tester', 'jwt-regex-tester', '[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+', 'g', 'Token: eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc123'],
    ['HTML Tag Regex Matcher', 'html-tag-regex-tester', '<([a-zA-Z][a-zA-Z0-9]*)\\b[^>]*>', 'g', '<div class="glass"><span>Hello</span></div>'],
    ['Hashtag Regex Extractor', 'hashtag-regex-tester', '#[A-Za-z0-9_]+', 'g', 'Tags: #ForgeKit #LiquidGlass #TypeScript'],
    ['IPv6 Regex Matcher', 'ipv6-regex-tester', '([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}', 'g', 'IP: 2001:0db8:85a3:0000:0000:8a2e:0370:7334'],
    ['Digit Sequence Regex Tester', 'digit-regex-tester', '\\b\\d+\\b', 'g', 'Ports: 80, 443, 5173, 8080']
  ];
  for (const [name, slug, pat, flags, input] of regexPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'developer',
        engine: 'codec',
        description: `Pre-configured ${name} with live match highlighting and capture group details.`,
        tags: ['regex', 'pattern', 'developer'],
        aliases: [name.toLowerCase()],
        icon: 'Regex',
        config: { mode: 'regex-tester', defaultPattern: pat, defaultFlags: flags, defaultInput: input }
      })
    );
  }

  // UUID, Hash, Timestamp, Chmod, Query, .env, Cron, HTTP, MIME, Semver, JWT tools
  const devMisc = [
    ['Batch UUID v4 Generator (20×)', 'batch-uuid-generator', 'uuid-generator', { defaultCount: 20 }, 'Fingerprint'],
    ['Single UUID v4 Generator', 'single-uuid-generator', 'uuid-generator', { defaultCount: 1 }, 'Fingerprint'],
    ['GUID Generator (10×)', 'guid-generator', 'uuid-generator', { defaultCount: 10 }, 'Fingerprint'],
    ['SHA-256 Hash Generator', 'sha256-hash-generator', 'hash-generator', { defaultAlgo: 'SHA-256', defaultInput: 'ForgeKit' }, 'Hash'],
    ['SHA-512 Hash Generator', 'sha512-hash-generator', 'hash-generator', { defaultAlgo: 'SHA-512', defaultInput: 'ForgeKit' }, 'Hash'],
    ['SHA-1 Checksum Generator', 'sha1-hash-generator', 'hash-generator', { defaultAlgo: 'SHA-1', defaultInput: 'ForgeKit' }, 'Hash'],
    ['SRI Payload SHA-256 Hasher', 'sri-payload-sha256', 'hash-generator', { defaultAlgo: 'SHA-256', defaultInput: 'console.log("ForgeKit");' }, 'Hash'],
    ['API Webhook Payload SHA-256', 'webhook-sha256-hasher', 'hash-generator', { defaultAlgo: 'SHA-256', defaultInput: '{"event":"ping"}' }, 'Hash'],
    ['Unix Timestamp Converter', 'unix-timestamp-converter', 'unix-timestamp', { defaultInput: '1700000000' }, 'CalendarClock'],
    ['Epoch Seconds to ISO Date', 'epoch-to-iso-date', 'unix-timestamp', { defaultInput: '1765500000' }, 'CalendarClock'],
    ['ISO Date to Unix Epoch', 'iso-date-to-epoch', 'unix-timestamp', { defaultInput: '2026-12-12T00:00:00Z' }, 'CalendarClock'],
    ['Milliseconds Timestamp Converter', 'milliseconds-timestamp-converter', 'unix-timestamp', { defaultInput: '1765500000000' }, 'CalendarClock'],
    ['Log Timestamp Decoder', 'log-timestamp-decoder', 'unix-timestamp', { defaultInput: '1735689600' }, 'CalendarClock'],
    ['Chmod Permission Calculator', 'chmod-calculator', 'chmod-calculator', { defaultInput: '755' }, 'Code2'],
    ['Chmod 755 Reference', 'chmod-755-helper', 'chmod-calculator', { defaultInput: '755' }, 'Code2'],
    ['Chmod 644 Reference', 'chmod-644-helper', 'chmod-calculator', { defaultInput: '644' }, 'Code2'],
    ['Chmod 600 Private Key Helper', 'chmod-600-helper', 'chmod-calculator', { defaultInput: '600' }, 'Code2'],
    ['URL Query String Parser (to JSON)', 'query-string-parser', 'query-string', { defaultInput: '?utm_source=forgekit&utm_medium=web&page=1&tag=ui&tag=glass' }, 'Link2'],
    ['UTM Campaign Parameter Inspector', 'utm-parameter-inspector', 'query-string', { defaultInput: 'https://forgekit.dev/?utm_source=producthunt&utm_campaign=launch' }, 'Link2'],
    ['.env to JSON Converter', 'env-to-json-converter', 'env-to-json', { defaultInput: 'PORT=5173\nVITE_APP_NAME="ForgeKit"\n# Comment line\nENABLE_PWA=true' }, 'FileCode2'],
    ['Docker .env Variables Parser', 'docker-env-parser', 'env-to-json', { defaultInput: 'POSTGRES_USER=admin\nPOSTGRES_DB=forgekit\nNODE_ENV=production' }, 'FileCode2'],
    ['Cron Expression Explainer', 'cron-expression-explainer', 'cron-explainer', { defaultInput: '0 9 * * 1-5' }, 'CalendarClock'],
    ['Every-5-Minutes Cron Inspector', 'cron-every-5-minutes', 'cron-explainer', { defaultInput: '*/5 * * * *' }, 'CalendarClock'],
    ['Midnight Daily Cron Explainer', 'cron-midnight-daily', 'cron-explainer', { defaultInput: '0 0 * * *' }, 'CalendarClock'],
    ['HTTP Status Code Reference', 'http-status-code-reference', 'http-status', { defaultInput: '' }, 'Code2'],
    ['HTTP 4xx Client Error Lookup', 'http-4xx-lookup', 'http-status', { defaultInput: '4' }, 'Code2'],
    ['HTTP 5xx Server Error Lookup', 'http-5xx-lookup', 'http-status', { defaultInput: '5' }, 'Code2'],
    ['MIME Type Lookup', 'mime-type-lookup', 'mime-types', { defaultInput: '' }, 'Code2'],
    ['Image MIME Types Reference', 'image-mime-types', 'mime-types', { defaultInput: 'image' }, 'Code2'],
    ['Semver Version Comparator', 'semver-comparator', 'semver-compare', { defaultInput: '1.4.2', defaultSecondaryInput: '1.5.0' }, 'Code2'],
    ['npm Package Semver Checker', 'npm-semver-checker', 'semver-compare', { defaultInput: '18.3.1', defaultSecondaryInput: '18.2.0' }, 'Code2'],
    ['JWT Expiry Status Checker', 'jwt-expiry-checker', 'jwt-decode', { defaultInput: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiaWF0IjoxNTE2MjM5MDIyLCJleHAiOjE5MDAwMDAwMDB9.sig' }, 'KeyRound'],
    ['JWT Claims & Header Inspector', 'jwt-claims-inspector', 'jwt-decode', { defaultInput: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJmb3JnZWtpdCIsInJvbGUiOiJhZG1pbiIsImV4cCI6MjEwMDAwMDAwMH0.sig' }, 'KeyRound']
  ];

  // Add 10 more practical codec presets so developer.json comfortably exceeds 80+ tools
  const extraDevPresets = [
    ['GraphQL Variables JSON Formatter', 'graphql-variables-formatter', 'json-format', { defaultAction: 'pretty', defaultInput: '{"limit":20,"offset":0,"filter":{"active":true}}' }, 'Braces'],
    ['cURL JSON Body Minifier', 'curl-json-minifier', 'json-format', { defaultAction: 'minify', defaultInput: '{\n  "grant_type": "client_credentials",\n  "scope": "read"\n}' }, 'Braces'],
    ['ESLint / Prettier Config Formatter', 'prettier-json-formatter', 'json-format', { defaultAction: 'pretty', defaultInput: '{"semi":true,"singleQuote":true,"tabWidth":2}' }, 'Braces'],
    ['Bearer Token Base64 Inspector', 'bearer-base64-decoder', 'base64', { defaultDirection: 'decode', defaultInput: 'Rm9yZ2VLaXQtQVBJLVRva2Vu' }, 'Binary'],
    ['Data URI Text Base64 Encoder', 'text-to-base64-encoder', 'base64', { defaultDirection: 'encode', defaultInput: '<h1>Hello</h1>' }, 'Binary'],
    ['Form URL-Encoded Query Parser', 'form-urlencoded-parser', 'query-string', { defaultInput: 'email=dev%40forgekit.dev&plan=free&newsletter=true' }, 'Link2'],
    ['REST API 2xx Success Status Guide', 'http-2xx-lookup', 'http-status', { defaultInput: '20' }, 'Code2'],
    ['Web Font & Asset MIME Reference', 'font-mime-types', 'mime-types', { defaultInput: 'woff' }, 'Code2'],
    ['Git Tag Semver Comparator', 'git-tag-semver-comparator', 'semver-compare', { defaultInput: 'v2.1.0', defaultSecondaryInput: 'v2.0.9' }, 'Code2'],
    ['JSON Array Validator', 'json-array-validator', 'json-format', { defaultAction: 'validate', defaultInput: '[{"id":1},{"id":2}]' }, 'Braces']
  ];

  for (const [name, slug, mode, cfg, icon] of [...devMisc, ...extraDevPresets]) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'developer',
        engine: 'codec',
        description: `${name} running 100% locally in your browser.`,
        tags: ['developer', mode, 'codec'],
        aliases: [name.toLowerCase()],
        icon,
        config: { mode, ...cfg }
      })
    );
  }

  return tools;
}

/* -------------------------------------------------------------------------- */
/* 5. IMAGE & PDF TOOLS (50+ tools)                                           */
/* -------------------------------------------------------------------------- */
function buildImagePdfTools() {
  const tools = [
    // 5 existing Phase 4 tools (exact IDs & slugs preserved)
    makeTool({
      id: 'image-compressor-converter',
      name: 'Image Compressor & Converter (WebP/PNG/JPG)',
      slug: 'image-compressor-converter',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Compress and convert images between WebP, JPEG, and PNG locally using HTML5 Canvas with live file size comparison.',
      tags: ['image', 'compress', 'webp', 'png', 'jpg', 'jpeg', 'converter', 'canvas'],
      aliases: ['png to webp', 'jpg compressor', 'reduce image size', 'image optimizer'],
      icon: 'ImageDown',
      popular: true,
      config: { mode: 'image-compress-convert', defaultFormat: 'image/webp', defaultQuality: 0.82 }
    }),
    makeTool({
      id: 'image-resizer',
      name: 'Image Resizer',
      slug: 'image-resizer',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Resize images to exact pixel dimensions with optional aspect-ratio locking and instant PNG, WebP, or JPEG export.',
      tags: ['resize', 'image', 'dimensions', 'pixels', 'aspect ratio', 'scale'],
      aliases: ['resize photo', 'change image size', 'image dimensions'],
      icon: 'Maximize2',
      config: { mode: 'image-resize', defaultFormat: 'image/png' }
    }),
    makeTool({
      id: 'qr-code-generator',
      name: 'QR Code Generator',
      slug: 'qr-code-generator',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Generate crisp QR codes for URLs, text, or UPI payment links with custom colors, sizes, and PNG/SVG download.',
      tags: ['qr', 'qr code', 'barcode', 'upi', 'url', 'svg', 'png'],
      aliases: ['create qr code', 'upi qr', 'url to qr', 'qr maker'],
      icon: 'QrCode',
      popular: true,
      config: { mode: 'qr-generator', defaultQrText: 'https://forgekit.dev' }
    }),
    makeTool({
      id: 'image-to-base64',
      name: 'Image to Base64',
      slug: 'image-to-base64',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Encode any PNG, JPEG, WebP, or SVG image into a copyable Data URL or raw Base64 string for HTML and CSS.',
      tags: ['base64', 'image', 'data url', 'encode', 'inline image', 'svg'],
      aliases: ['img to base64', 'data uri generator', 'image encoder'],
      icon: 'FileCode2',
      config: { mode: 'image-to-base64' }
    }),
    makeTool({
      id: 'pdf-merger',
      name: 'PDF Merger',
      slug: 'pdf-merger',
      category: 'image-pdf',
      engine: 'canvas-pdf',
      description: 'Combine multiple PDF documents in any order 100% locally in your browser with zero server uploads.',
      tags: ['pdf', 'merge', 'combine', 'documents', 'pdf-lib'],
      aliases: ['combine pdf', 'join pdf', 'merge pdf files'],
      icon: 'Files',
      popular: true,
      config: { mode: 'pdf-merge' }
    })
  ];

  // Format conversion & compression presets
  const imageConvPresets = [
    ['JPG to WebP Converter', 'jpg-to-webp', 'image/webp', 0.82],
    ['PNG to WebP Converter', 'png-to-webp', 'image/webp', 0.85],
    ['WebP to PNG Converter', 'webp-to-png', 'image/png', 1.0],
    ['WebP to JPG Converter', 'webp-to-jpg', 'image/jpeg', 0.9],
    ['PNG to JPG Converter', 'png-to-jpg', 'image/jpeg', 0.9],
    ['JPG to PNG Converter', 'jpg-to-png', 'image/png', 1.0],
    ['High-Compression WebP Optimizer (60%)', 'high-compression-webp', 'image/webp', 0.6],
    ['Lossless PNG Exporter', 'lossless-png-converter', 'image/png', 1.0],
    ['Low-Size JPEG Compressor (70%)', 'jpeg-compressor-70', 'image/jpeg', 0.7],
    ['E-Commerce Product Image WebP Optimizer', 'ecommerce-webp-optimizer', 'image/webp', 0.8],
    ['Blog Hero Image WebP Compressor', 'blog-image-webp-compressor', 'image/webp', 0.78],
    ['Avatar & Profile Photo Compressor', 'avatar-photo-compressor', 'image/webp', 0.82],
    ['Screenshot PNG to WebP Converter', 'screenshot-png-to-webp', 'image/webp', 0.85],
    ['Thumbnail JPEG Optimizer', 'thumbnail-jpeg-optimizer', 'image/jpeg', 0.8]
  ];
  for (const [name, slug, fmt, qual] of imageConvPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'image-pdf',
        engine: 'canvas-pdf',
        description: `${name} running 100% client-side on HTML5 Canvas with instant download.`,
        tags: ['image', 'convert', 'compress', fmt.split('/')[1]],
        aliases: [name.toLowerCase()],
        icon: 'ImageDown',
        config: { mode: 'image-compress-convert', defaultFormat: fmt, defaultQuality: qual }
      })
    );
  }

  // Social media & standard image resizer presets
  const resizePresets = [
    ['Instagram Square Resizer (1080×1080)', 'instagram-square-resizer', 1080, 1080, false, 'image/jpeg'],
    ['Instagram Portrait Resizer (1080×1350)', 'instagram-portrait-resizer', 1080, 1350, false, 'image/jpeg'],
    ['Instagram Story Resizer (1080×1920)', 'instagram-story-resizer', 1080, 1920, false, 'image/jpeg'],
    ['YouTube Thumbnail Resizer (1280×720)', 'youtube-thumbnail-resizer', 1280, 720, false, 'image/jpeg'],
    ['LinkedIn Banner Resizer (1584×396)', 'linkedin-banner-resizer', 1584, 396, false, 'image/png'],
    ['LinkedIn Post Image Resizer (1200×627)', 'linkedin-post-resizer', 1200, 627, false, 'image/png'],
    ['X / Twitter Header Resizer (1500×500)', 'twitter-header-resizer', 1500, 500, false, 'image/png'],
    ['X / Twitter Post Resizer (1200×675)', 'twitter-post-resizer', 1200, 675, false, 'image/jpeg'],
    ['Facebook Cover Resizer (820×312)', 'facebook-cover-resizer', 820, 312, false, 'image/jpeg'],
    ['Passport Photo Resizer (413×531)', 'passport-photo-resizer', 413, 531, false, 'image/jpeg'],
    ['Favicon 32×32 PNG Resizer', 'favicon-32-resizer', 32, 32, false, 'image/png'],
    ['Favicon 64×64 PNG Resizer', 'favicon-64-resizer', 64, 64, false, 'image/png'],
    ['PWA App Icon 192×192 Resizer', 'pwa-icon-192-resizer', 192, 192, false, 'image/png'],
    ['PWA App Icon 512×512 Resizer', 'pwa-icon-512-resizer', 512, 512, false, 'image/png'],
    ['Open Graph OG Image Resizer (1200×630)', 'og-image-resizer', 1200, 630, false, 'image/png'],
    ['HD 720p Image Resizer (1280×720)', 'hd-720p-resizer', 1280, 720, true, 'image/webp'],
    ['Full HD 1080p Image Resizer (1920×1080)', 'full-hd-1080p-resizer', 1920, 1080, true, 'image/webp'],
    ['4K UHD Image Resizer (3840×2160)', '4k-uhd-resizer', 3840, 2160, true, 'image/webp'],
    ['Square Product 1000×1000 Resizer', 'square-1000-product-resizer', 1000, 1000, false, 'image/webp']
  ];
  for (const [name, slug, w, h, lock, fmt] of resizePresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'image-pdf',
        engine: 'canvas-pdf',
        description: `Resize any photo to ${w}×${h}px cleanly in your browser.`,
        tags: ['resize', 'social media', `${w}x${h}`, 'image'],
        aliases: [name.toLowerCase()],
        icon: 'Maximize2',
        config: {
          mode: 'image-resize',
          defaultWidth: w,
          defaultHeight: h,
          defaultLockAspect: lock,
          defaultFormat: fmt
        }
      })
    );
  }

  // Base64 image presets
  const base64Presets = [
    ['PNG to Base64 Data URL', 'png-to-base64'],
    ['SVG to Data URL Encoder', 'svg-to-data-url'],
    ['WebP to Base64 Encoder', 'webp-to-base64'],
    ['CSS Background Data URI Generator', 'css-background-data-uri']
  ];
  for (const [name, slug] of base64Presets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'image-pdf',
        engine: 'canvas-pdf',
        description: `${name} for inline HTML/CSS embedding without external HTTP requests.`,
        tags: ['base64', 'data url', 'image'],
        aliases: [name.toLowerCase()],
        icon: 'FileCode2',
        config: { mode: 'image-to-base64' }
      })
    );
  }

  // QR presets
  const qrPresets = [
    ['Website URL QR Code Generator', 'url-qr-generator', 'https://forgekit.dev'],
    ['Wi-Fi Network QR Code Generator', 'wifi-qr-generator', 'WIFI:T:WPA;S:MyWiFiNetwork;P:MyPassword;;'],
    ['UPI Payment QR Code Generator', 'upi-payment-qr-generator', 'upi://pay?pa=merchant@upi&pn=ForgeKit&cu=INR'],
    ['Email (mailto) QR Code Generator', 'email-qr-generator', 'mailto:hello@forgekit.dev?subject=Hello'],
    ['Phone Call (tel) QR Code Generator', 'phone-qr-generator', 'tel:+919876543210'],
    ['WhatsApp Chat QR Code Generator', 'whatsapp-qr-generator', 'https://wa.me/919876543210?text=Hello'],
    ['SMS Text QR Code Generator', 'sms-qr-generator', 'smsto:+919876543210:Hello'],
    ['vCard Contact QR Code Generator', 'vcard-qr-generator', 'BEGIN:VCARD\nVERSION:3.0\nFN:ForgeKit User\nTEL:+919876543210\nEND:VCARD'],
    ['Event & App Link QR Generator', 'event-link-qr-generator', 'https://forgekit.dev/tool/qr-code-generator'],
    ['High-Resolution SVG QR Generator', 'svg-qr-generator', 'https://forgekit.dev']
  ];
  for (const [name, slug, text] of qrPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'image-pdf',
        engine: 'canvas-pdf',
        description: `${name} with PNG and crisp vector SVG download.`,
        tags: ['qr', 'qr code', 'barcode'],
        aliases: [name.toLowerCase()],
        icon: 'QrCode',
        config: { mode: 'qr-generator', defaultQrText: text }
      })
    );
  }

  // PDF presets
  const pdfPresets = [
    ['PDF Splitter (By Page Range)', 'pdf-splitter', 'pdf-split'],
    ['Extract PDF Pages', 'extract-pdf-pages', 'pdf-split'],
    ['PDF First Pages Extractor', 'pdf-first-pages-extractor', 'pdf-split'],
    ['Combine & Reorder PDFs', 'combine-reorder-pdfs', 'pdf-merge'],
    ['Join PDF Invoices & Receipts', 'join-pdf-invoices', 'pdf-merge']
  ];
  for (const [name, slug, mode] of pdfPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'image-pdf',
        engine: 'canvas-pdf',
        description: `${name} 100% locally in your browser using client-side pdf-lib.`,
        tags: ['pdf', mode, 'documents'],
        aliases: [name.toLowerCase()],
        icon: 'Files',
        config: { mode }
      })
    );
  }

  return tools;
}

/* -------------------------------------------------------------------------- */
/* 6. VISUAL & CSS TOOLS (40+ tools)                                          */
/* -------------------------------------------------------------------------- */
function buildVisualTools() {
  const tools = [
    // 5 existing Phase 4 tools (exact IDs & slugs preserved)
    makeTool({
      id: 'color-converter',
      name: 'HEX / RGB / HSL / OKLCH Color Converter',
      slug: 'color-converter',
      category: 'visual',
      engine: 'visual',
      description: 'Convert colors seamlessly between HEX, RGB, HSL, and modern CSS OKLCH with live swatch preview and sliders.',
      tags: ['color', 'hex', 'rgb', 'hsl', 'oklch', 'css', 'palette'],
      aliases: ['hex to rgb', 'rgb to hsl', 'oklch converter', 'color picker'],
      icon: 'Pipette',
      popular: true,
      config: { mode: 'color-converter', defaultHex: '#38bdf8' }
    }),
    makeTool({
      id: 'wcag-color-contrast-checker',
      name: 'WCAG Color Contrast Checker',
      slug: 'wcag-color-contrast-checker',
      category: 'visual',
      engine: 'visual',
      description: 'Verify foreground and background color pairs against WCAG 2.1 AA and AAA accessibility contrast standards.',
      tags: ['wcag', 'contrast', 'accessibility', 'a11y', 'color', 'aa', 'aaa'],
      aliases: ['contrast checker', 'a11y contrast', 'color accessibility'],
      icon: 'Contrast',
      config: { mode: 'wcag-contrast', defaultFg: '#f8fafc', defaultBg: '#0f172a' }
    }),
    makeTool({
      id: 'css-gradient-generator',
      name: 'CSS Gradient Generator',
      slug: 'css-gradient-generator',
      category: 'visual',
      engine: 'visual',
      description: 'Design multi-stop linear, radial, and conic CSS gradients with live angle and stop controls.',
      tags: ['css', 'gradient', 'linear', 'radial', 'conic', 'background'],
      aliases: ['gradient maker', 'background gradient', 'css linear gradient'],
      icon: 'Blend',
      config: { mode: 'gradient-generator' }
    }),
    makeTool({
      id: 'liquid-glass-generator',
      name: 'Liquid Glass / Glassmorphism Generator',
      slug: 'liquid-glass-generator',
      category: 'visual',
      engine: 'visual',
      description: 'Craft frosted Liquid Glass CSS cards with live backdrop blur, saturation, fill opacity, border highlight, and radius controls.',
      tags: ['glassmorphism', 'liquid glass', 'backdrop-filter', 'blur', 'css', 'frosted'],
      aliases: ['glass css generator', 'frosted glass css', 'glassmorphism maker'],
      icon: 'Layers',
      popular: true,
      config: { mode: 'glassmorphism-generator' }
    }),
    makeTool({
      id: 'css-box-shadow-generator',
      name: 'CSS Box-Shadow Generator',
      slug: 'css-box-shadow-generator',
      category: 'visual',
      engine: 'visual',
      description: 'Tune X/Y offsets, blur, spread, color, opacity, and inset shadows visually with one-click CSS export.',
      tags: ['box-shadow', 'shadow', 'css', 'elevation', 'inset'],
      aliases: ['shadow generator', 'css shadow', 'drop shadow css'],
      icon: 'BoxSelect',
      config: { mode: 'box-shadow-generator' }
    })
  ];

  const visualPresets = [
    ['HEX to RGB Color Converter', 'hex-to-rgb-converter', 'color-converter', { defaultHex: '#38bdf8' }, 'Pipette'],
    ['RGB to HEX Color Converter', 'rgb-to-hex-converter', 'color-converter', { defaultHex: '#a855f7' }, 'Pipette'],
    ['HEX to HSL Color Converter', 'hex-to-hsl-converter', 'color-converter', { defaultHex: '#f472b6' }, 'Pipette'],
    ['RGB to OKLCH Color Converter', 'rgb-to-oklch-converter', 'color-converter', { defaultHex: '#22d3ee' }, 'Pipette'],
    ['Modern CSS OKLCH Color Picker', 'oklch-color-picker', 'color-converter', { defaultHex: '#818cf8' }, 'Pipette'],
    ['Emerald Green Color Inspector', 'emerald-color-converter', 'color-converter', { defaultHex: '#10b981' }, 'Pipette'],
    ['Slate Dark Surface HEX Converter', 'dark-surface-hex-converter', 'color-converter', { defaultHex: '#0b1020' }, 'Pipette'],
    ['Amber Accent Color Converter', 'amber-color-converter', 'color-converter', { defaultHex: '#f59e0b' }, 'Pipette'],
    ['Rose Accent Color Converter', 'rose-color-converter', 'color-converter', { defaultHex: '#f43f5e' }, 'Pipette'],
    ['WCAG AA Body Text Contrast Checker', 'wcag-aa-contrast-checker', 'wcag-contrast', { defaultFg: '#e2e8f0', defaultBg: '#0f172a' }, 'Contrast'],
    ['WCAG AAA High Contrast Checker', 'wcag-aaa-contrast-checker', 'wcag-contrast', { defaultFg: '#ffffff', defaultBg: '#090d16' }, 'Contrast'],
    ['Light Mode Text Contrast Checker', 'light-mode-contrast-checker', 'wcag-contrast', { defaultFg: '#0f172a', defaultBg: '#f8fafc' }, 'Contrast'],
    ['Button Foreground Contrast Auditor', 'button-contrast-auditor', 'wcag-contrast', { defaultFg: '#0f172a', defaultBg: '#38bdf8' }, 'Contrast'],
    ['CSS Linear Gradient Maker', 'css-linear-gradient-generator', 'gradient-generator', { defaultGradType: 'linear' }, 'Blend'],
    ['CSS Radial Gradient Maker', 'css-radial-gradient-generator', 'gradient-generator', { defaultGradType: 'radial' }, 'Blend'],
    ['CSS Conic Gradient Maker', 'css-conic-gradient-generator', 'gradient-generator', { defaultGradType: 'conic' }, 'Blend'],
    ['Aurora Mesh Gradient Builder', 'aurora-gradient-builder', 'gradient-generator', { defaultGradType: 'linear' }, 'Blend'],
    ['Glass Button Gradient Designer', 'button-gradient-designer', 'gradient-generator', { defaultGradType: 'linear' }, 'Blend'],
    ['Frosted Navbar Glass CSS Maker', 'frosted-navbar-glass-maker', 'glassmorphism-generator', {}, 'Layers'],
    ['Dark Mode Glass Card Generator', 'dark-glass-card-generator', 'glassmorphism-generator', {}, 'Layers'],
    ['Light Mode Glass Surface Generator', 'light-glass-card-generator', 'glassmorphism-generator', {}, 'Layers'],
    ['Subtle UI Card Shadow Generator', 'subtle-card-shadow-generator', 'box-shadow-generator', {}, 'BoxSelect'],
    ['Neon Glow Box-Shadow Generator', 'neon-glow-shadow-generator', 'box-shadow-generator', {}, 'BoxSelect'],
    ['Inset Neumorphic Shadow Generator', 'inset-shadow-generator', 'box-shadow-generator', {}, 'BoxSelect'],
    ['CSS Border-Radius Generator', 'css-border-radius-generator', 'border-radius-generator', {}, 'BoxSelect'],
    ['4-Corner Asymmetric Radius Builder', 'asymmetric-border-radius', 'border-radius-generator', {}, 'BoxSelect'],
    ['Squircle Card Border Radius Helper', 'squircle-border-radius', 'border-radius-generator', {}, 'BoxSelect'],
    ['Fluid Typography clamp() Generator', 'fluid-typography-clamp-generator', 'clamp-generator', {}, 'Type'],
    ['Responsive H1 Heading clamp() Calculator', 'h1-clamp-calculator', 'clamp-generator', {}, 'Type'],
    ['Responsive Body Font clamp() Calculator', 'body-clamp-calculator', 'clamp-generator', {}, 'Type'],
    ['CSS Text-Shadow Generator', 'css-text-shadow-generator', 'text-shadow-generator', {}, 'Type'],
    ['Neon Glow Text-Shadow Designer', 'neon-text-shadow-generator', 'text-shadow-generator', {}, 'Type'],
    ['CSS Filter Playground (Blur/Contrast/Hue)', 'css-filter-generator', 'css-filter-generator', {}, 'Palette'],
    ['Grayscale & Vintage CSS Filter Tester', 'grayscale-css-filter', 'css-filter-generator', {}, 'Palette'],
    ['Hue-Rotate & Saturate Filter Maker', 'hue-saturate-css-filter', 'css-filter-generator', {}, 'Palette'],
    ['Aspect Ratio Calculator (16:9 / 4:3 / CSS)', 'aspect-ratio-calculator', 'aspect-ratio-calculator', {}, 'Maximize2'],
    ['16:9 Video Aspect Ratio Checker', '16-9-aspect-ratio-checker', 'aspect-ratio-calculator', {}, 'Maximize2'],
    ['CSS aspect-ratio Property Helper', 'css-aspect-ratio-helper', 'aspect-ratio-calculator', {}, 'Maximize2']
  ];

  for (const [name, slug, mode, cfg, icon] of visualPresets) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'visual',
        engine: 'visual',
        description: `${name} with real-time preview and one-click CSS export.`,
        tags: ['css', 'visual', 'design', mode],
        aliases: [name.toLowerCase()],
        icon,
        config: { mode, ...cfg }
      })
    );
  }

  return tools;
}

/* -------------------------------------------------------------------------- */
/* 7. DATE & EVERYDAY TOOLS (30+ tools)                                       */
/* -------------------------------------------------------------------------- */
function buildDateEverydayTools() {
  const tools = [
    // 5 existing Phase 3 tools (exact IDs & slugs preserved)
    makeTool({
      id: 'password-generator',
      name: 'Password Generator',
      slug: 'password-generator',
      category: 'date-everyday',
      engine: 'date-utility',
      description: 'Generate cryptographically secure passwords with custom length, character sets, entropy bits, and strength rating.',
      tags: ['password', 'security', 'random', 'entropy', 'generator', 'crypto'],
      aliases: ['strong password', 'random password', 'passphrase generator'],
      icon: 'Lock',
      popular: true,
      config: { mode: 'password-generator', defaultLength: 16 }
    }),
    makeTool({
      id: 'age-calculator',
      name: 'Age Calculator',
      slug: 'age-calculator',
      category: 'date-everyday',
      engine: 'date-utility',
      description: 'Calculate exact age in years, months, days, total weeks, total hours, and days until your next birthday.',
      tags: ['age', 'birthday', 'dob', 'date', 'years', 'months'],
      aliases: ['dob calculator', 'how old am i', 'birthday countdown'],
      icon: 'Cake',
      config: { mode: 'age-calculator', defaultBirthDate: '1998-05-15' }
    }),
    makeTool({
      id: 'date-difference-calculator',
      name: 'Date Difference Calculator',
      slug: 'date-difference-calculator',
      category: 'date-everyday',
      engine: 'date-utility',
      description: 'Find total days, weeks, business weekdays, and weekend days between any two calendar dates.',
      tags: ['date diff', 'days between', 'business days', 'calendar', 'duration'],
      aliases: ['days calculator', 'date duration', 'working days calculator'],
      icon: 'CalendarRange',
      config: { mode: 'date-diff', defaultStartDate: '2026-01-01', defaultEndDate: '2026-12-31' }
    }),
    makeTool({
      id: 'world-clock',
      name: 'World Clock',
      slug: 'world-clock',
      category: 'date-everyday',
      engine: 'date-utility',
      description: 'Track live local time, UTC offsets, and dates across global cities and timezones in real time.',
      tags: ['world clock', 'timezone', 'utc', 'ist', 'est', 'time'],
      aliases: ['time zones', 'global clock', 'utc clock', 'city time'],
      icon: 'Globe',
      config: { mode: 'world-clock' }
    }),
    makeTool({
      id: 'pomodoro-focus-timer',
      name: 'Pomodoro Focus Timer',
      slug: 'pomodoro-focus-timer',
      category: 'date-everyday',
      engine: 'date-utility',
      description: 'Stay focused with a Liquid Glass 25/5/15 Pomodoro timer, progress ring, and completed session tracking.',
      tags: ['pomodoro', 'timer', 'focus', 'productivity', 'countdown', 'study'],
      aliases: ['focus timer', '25 minute timer', 'study timer'],
      icon: 'Timer',
      config: { mode: 'pomodoro-timer' }
    })
  ];

  const extraDateEveryday = [
    ['IST / India Live Clock', 'ist-india-world-clock', 'world-clock', { defaultFilter: 'India' }, 'Globe'],
    ['US Eastern (New York) Live Clock', 'us-eastern-world-clock', 'world-clock', { defaultFilter: 'New York' }, 'Globe'],
    ['US Pacific (San Francisco) Live Clock', 'us-pacific-world-clock', 'world-clock', { defaultFilter: 'San Francisco' }, 'Globe'],
    ['London (GMT/BST) Live Clock', 'london-gmt-world-clock', 'world-clock', { defaultFilter: 'London' }, 'Globe'],
    ['UTC Coordinated Universal Clock', 'utc-world-clock', 'world-clock', { defaultFilter: 'UTC' }, 'Globe'],
    ['Tokyo (JST) Live Clock', 'tokyo-jst-world-clock', 'world-clock', { defaultFilter: 'Tokyo' }, 'Globe'],
    ['Working & Business Days Calculator', 'working-business-days-calculator', 'date-diff', { defaultStartDate: '2026-01-01', defaultEndDate: '2026-03-31' }, 'CalendarRange'],
    ['Project Sprint Days Counter', 'project-sprint-days-counter', 'date-diff', { defaultStartDate: '2026-12-01', defaultEndDate: '2026-12-15' }, 'CalendarRange'],
    ['Add Days to Date Calculator', 'add-days-to-date', 'date-math', { defaultOperation: 'add', defaultAmount: 30, defaultUnit: 'days' }, 'CalendarClock'],
    ['Subtract Days from Date Calculator', 'subtract-days-from-date', 'date-math', { defaultOperation: 'subtract', defaultAmount: 14, defaultUnit: 'days' }, 'CalendarClock'],
    ['Add Weeks to Date Calculator', 'add-weeks-to-date', 'date-math', { defaultOperation: 'add', defaultAmount: 6, defaultUnit: 'weeks' }, 'CalendarClock'],
    ['Add Months to Date Calculator', 'add-months-to-date', 'date-math', { defaultOperation: 'add', defaultAmount: 3, defaultUnit: 'months' }, 'CalendarClock'],
    ['Exact DOB & Birthday Countdown', 'dob-birthday-countdown', 'age-calculator', { defaultBirthDate: '2000-01-01' }, 'Cake'],
    ['Deep Work 50/10 Pomodoro Timer', 'deep-work-50-10-pomodoro', 'pomodoro-timer', { defaultWorkMinutes: 50, defaultBreakMinutes: 10 }, 'Timer'],
    ['Countdown Timer', 'countdown-timer', 'countdown', { defaultMinutes: 10 }, 'Timer'],
    ['5-Minute Quick Break Timer', '5-minute-countdown-timer', 'countdown', { defaultMinutes: 5 }, 'Timer'],
    ['15-Minute Standup Countdown Timer', '15-minute-countdown-timer', 'countdown', { defaultMinutes: 15 }, 'Timer'],
    ['Online Lap Stopwatch', 'online-stopwatch', 'stopwatch', {}, 'Timer'],
    ['Strong 24-Char Password Generator', 'strong-24-char-password', 'password-generator', { defaultPreset: 'strong', defaultLength: 24 }, 'Lock'],
    ['Numeric PIN Code Generator', 'pin-code-generator', 'password-generator', { defaultPreset: 'pin', defaultLength: 6 }, 'Lock'],
    ['Memorable Passphrase Generator', 'memorable-passphrase-generator', 'password-generator', { defaultPreset: 'memorable' }, 'Lock'],
    ['Dice Roller (2d6)', 'dice-roller', 'randomizer', { defaultRandomMode: 'dice' }, 'Sparkles'],
    ['Coin Flipper (Heads / Tails)', 'coin-flip', 'randomizer', { defaultRandomMode: 'coin' }, 'Sparkles'],
    ['Random Number Generator (RNG)', 'random-number-generator', 'randomizer', { defaultRandomMode: 'number' }, 'Sparkles'],
    ['Random Name / Raffle Picker', 'random-name-picker', 'randomizer', { defaultRandomMode: 'picker' }, 'Sparkles'],
    ['Random Team Splitter', 'random-team-splitter', 'randomizer', { defaultRandomMode: 'teams' }, 'Sparkles'],
    ['Yes / No Quick Decision Flipper', 'yes-no-decision-flipper', 'randomizer', { defaultRandomMode: 'coin' }, 'Sparkles']
  ];

  for (const [name, slug, mode, cfg, icon] of extraDateEveryday) {
    tools.push(
      makeTool({
        id: slug,
        name,
        slug,
        category: 'date-everyday',
        engine: 'date-utility',
        description: `${name} running 100% locally in your browser.`,
        tags: ['date', 'everyday', mode],
        aliases: [name.toLowerCase()],
        icon,
        config: { mode, ...cfg }
      })
    );
  }

  return tools;
}

const files = [
  ['converters.json', buildConverters()],
  ['calculators.json', buildCalculators()],
  ['text.json', buildTextTools()],
  ['developer.json', buildDeveloperTools()],
  ['image-pdf.json', buildImagePdfTools()],
  ['visual.json', buildVisualTools()],
  ['date-everyday.json', buildDateEverydayTools()]
];

const seenIds = new Set();
const seenSlugs = new Set();
let total = 0;

for (const [filename, tools] of files) {
  for (const t of tools) {
    if (seenIds.has(t.id)) {
      throw new Error(`Duplicate tool id: ${t.id} in ${filename}`);
    }
    if (seenSlugs.has(t.slug)) {
      throw new Error(`Duplicate tool slug: ${t.slug} in ${filename}`);
    }
    seenIds.add(t.id);
    seenSlugs.add(t.slug);
  }
  total += tools.length;
  fs.writeFileSync(
    path.join(registryDir, filename),
    JSON.stringify(tools, null, 2) + '\n',
    'utf8'
  );
  console.log(`Wrote ${filename}: ${tools.length} tools`);
}

console.log(`Total tools generated: ${total}`);
if (total < 525) {
  throw new Error(`Expected >= 525 tools, got ${total}`);
}

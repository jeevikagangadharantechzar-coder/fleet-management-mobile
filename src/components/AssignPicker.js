import { useEffect, useState } from 'react';
import { CarFront, IdCard } from 'lucide-react-native';
import { tripAdmin } from '../api';
import Dropdown from './Dropdown';
import { ErrorBanner } from './ui';

/**
 * Vehicle + driver dropdowns for a trip's time window (same lists as the web dropdowns).
 * Only valid choices are offered: the server lists free vehicles (active, documents valid,
 * not due for service) and free drivers (valid licence, active app account); the chosen
 * vehicle then limits the drivers to those holding its licence class.
 * `excludeTripId` keeps the trip's current vehicle/driver selectable when reassigning.
 * `optional` adds an "Assign later" choice.
 */
export default function AssignPicker({ startTime, endTime, excludeTripId, vehicleId, driverId, onVehicle, onDriver, optional = false }) {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const startIso = startTime?.toISOString?.() || startTime;
  const endIso = endTime?.toISOString?.() || endTime;

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    Promise.all([tripAdmin.availableVehicles(startIso, endIso, excludeTripId), tripAdmin.availableDrivers(startIso, endIso, excludeTripId)])
      .then(([v, d]) => {
        if (!alive) return;
        const vs = v.vehicles || [];
        const ds = d.drivers || [];
        setVehicles(vs);
        setDrivers(ds);
        // drop a choice that is no longer free for the new time window
        if (vehicleId && !vs.some((x) => x._id === vehicleId)) onVehicle('');
        if (driverId && !ds.some((x) => x._id === driverId)) onDriver('');
      })
      .catch((err) => alive && setError(`Could not load availability: ${err.message}`))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startIso, endIso, excludeTripId]);

  const holds = (d, cls) => !cls || (d?.licenseClass || []).includes(cls);
  const needs = vehicles.find((v) => v._id === vehicleId)?.requiredLicenceClass || '';
  const driverList = drivers.filter((d) => holds(d, needs));

  const pickVehicle = (id) => {
    onVehicle(id);
    // a chosen driver without the licence the new vehicle needs is cleared
    const cls = vehicles.find((v) => v._id === id)?.requiredLicenceClass;
    if (driverId && !holds(drivers.find((d) => d._id === driverId), cls)) onDriver('');
  };

  const later = optional ? [{ value: '', label: 'Assign later' }] : [];
  const vehicleOptions = [
    ...later,
    ...vehicles.map((v) => ({
      value: v._id,
      label: `${v.registrationNumber} — ${v.name}`,
      sublabel: [v.type, v.capacity ? `${v.capacity} seats` : null, v.requiredLicenceClass ? `needs ${v.requiredLicenceClass}` : null].filter(Boolean).join(' · '),
    })),
  ];
  const driverOptions = [
    ...later,
    ...driverList.map((d) => ({
      value: d._id,
      label: d.fullName || d.user?.name || 'Driver',
      sublabel: [(d.licenseClass || []).join('/') || 'no class', d.licenseNumber, d.phone].filter(Boolean).join(' · '),
    })),
  ];

  return (
    <>
      <ErrorBanner message={error} />
      <Dropdown
        label="Vehicle"
        icon={CarFront}
        value={vehicleId}
        options={vehicleOptions}
        onChange={pickVehicle}
        disabled={loading || !!error}
        placeholder={optional ? 'Assign later' : 'Select an available vehicle'}
        emptyText="No vehicle is free for this time."
        hint={loading ? 'Checking availability…' : `${vehicles.length} vehicle${vehicles.length === 1 ? '' : 's'} free, documents valid and not due for service`}
      />
      <Dropdown
        label="Driver"
        icon={IdCard}
        value={driverId}
        options={driverOptions}
        onChange={onDriver}
        disabled={loading || !!error}
        placeholder={optional ? 'Assign later' : 'Select an available driver'}
        emptyText={needs ? `No free driver holds a ${needs} licence for this time.` : 'No driver is free for this time.'}
        hint={
          loading
            ? 'Checking availability…'
            : needs
              ? `${driverList.length} free driver${driverList.length === 1 ? '' : 's'} with a ${needs} licence`
              : `${driverList.length} driver${driverList.length === 1 ? '' : 's'} free with a valid licence and app account`
        }
      />
    </>
  );
}

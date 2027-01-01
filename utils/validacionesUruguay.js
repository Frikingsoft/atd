
export const DEPARTAMENTOS_URUGUAY = Object.freeze([
  'Artigas',
  'Canelones',
  'Cerro Largo',
  'Colonia',
  'Durazno',
  'Flores',
  'Florida',
  'Lavalleja',
  'Maldonado',
  'Montevideo',
  'Paysandú',
  'Río Negro',
  'Rivera',
  'Rocha',
  'Salto',
  'San José',
  'Soriano',
  'Tacuarembó',
  'Treinta y Tres'
]);

export const validarCedulaUruguaya = (cedula) => {
  if (typeof cedula !== 'string' || !/^\d{8}$/.test(cedula)) {
    return false;
  }

  const pesos = [2, 9, 8, 7, 6, 3, 4];

  const suma = pesos.reduce(
    (total, peso, index) =>
      total + Number(cedula[index]) * peso,
    0
  );

  const digitoVerificador = (10 - (suma % 10)) % 10;

  return Number(cedula[7]) === digitoVerificador;
};

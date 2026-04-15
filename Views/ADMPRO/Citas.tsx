import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  Platform
} from 'react-native';

import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import HeaderAdmin from '../../components/HeaderAdmin';
import { registrarCitaService } from '../../services/citasServiceAdm';
import {
  getCajonesDisponiblesService,
  getCajonesDisponiblesFiltradosService,
} from '../../services/cajonesService';

export default function CitasAdmin() {

  // ── Campos Cita ──
  const [motivo, setMotivo] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [horaInicio, setHoraInicio] = useState('');
  const [horaFin, setHoraFin] = useState('');
  const [estado, setEstado] = useState('Confirmada');

  // ── Cajones ──
  // todosLosCajones: lista completa cargada al inicio con GET
  const [todosLosCajones, setTodosLosCajones] = useState<any[]>([]);
  // cajonesMostrados: lista que se muestra (puede ser filtrada o completa)
  const [cajonesMostrados, setCajonesMostrados] = useState<any[]>([]);
  const [cajonSeleccionado, setCajonSeleccionado] = useState<number | null>(null);
  const [loadingCajones, setLoadingCajones] = useState(false);
  const [cajonesYaCargados, setCajonesYaCargados] = useState(false);
  const [cajonesVisible, setCajonesVisible] = useState(false);

  // ── Invitados ──
  const [invitados, setInvitados] = useState<any[]>([]);
  const [nuevoInvitado, setNuevoInvitado] = useState({
    nombre: '',
    correo: '',
    empresa: '',
    tipo_visitante: '',
  });

  const [loading, setLoading] = useState(false);

  // ── Pickers ──
  const [showFechaInicioPicker, setShowFechaInicioPicker] = useState(false);
  const [showFechaFinPicker, setShowFechaFinPicker] = useState(false);
  const [showHoraInicioPicker, setShowHoraInicioPicker] = useState(false);
  const [showHoraFinPicker, setShowHoraFinPicker] = useState(false);

  const [fontsLoaded] = useFonts({
    Poppins: require('../../assets/fonts/Poppins/Poppins-Regular.ttf'),
    'Poppins-SemiBold': require('../../assets/fonts/Poppins/Poppins-SemiBold.ttf'),
    Inter: require('../../assets/fonts/Inter/Inter_28pt-Regular.ttf'),
  });

  // ── Al montar: cargar cajones disponibles con GET ──
  useEffect(() => {
    cargarCajonesIniciales();
  }, []);

  const cargarCajonesIniciales = async () => {
    setLoadingCajones(true);
    try {
      const data = await getCajonesDisponiblesService();
      setTodosLosCajones(data);
      setCajonesMostrados(data);  // Por defecto mostramos todos
      setCajonesYaCargados(true);
    } catch (error) {
      console.log("Error cargando cajones iniciales:", error);
    } finally {
      setLoadingCajones(false);
    }
  };

  // ── Pickers handlers ──
  const handleDateChange = (event: any, selectedDate?: Date, type?: 'fi' | 'ff') => {
    if (Platform.OS === 'android') {
      if (type === 'fi') setShowFechaInicioPicker(false);
      if (type === 'ff') setShowFechaFinPicker(false);
    }
    if (event.type === 'set' && selectedDate) {
      const fecha = selectedDate.toISOString().split('T')[0];
      if (type === 'fi') setFechaInicio(fecha);
      if (type === 'ff') setFechaFin(fecha);
      // Resetear selección si cambian las fechas
      setCajonSeleccionado(null);
      setCajonesMostrados(todosLosCajones);
    }
  };

  const handleTimeChange = (event: any, selectedDate?: Date, type?: 'hi' | 'hf') => {
    if (Platform.OS === 'android') {
      if (type === 'hi') setShowHoraInicioPicker(false);
      if (type === 'hf') setShowHoraFinPicker(false);
    }
    if (event.type === 'set' && selectedDate) {
      const hora = selectedDate.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      if (type === 'hi') setHoraInicio(hora);
      if (type === 'hf') setHoraFin(hora);
      // Resetear selección si cambian las horas
      setCajonSeleccionado(null);
      setCajonesMostrados(todosLosCajones);
    }
  };

  // ── Filtrar cajones por fecha/hora (POST) ──
  const filtrarCajones = async () => {
    if (!fechaInicio || !fechaFin || !horaInicio || !horaFin) {
      Alert.alert(
        'Completa las fechas y horas',
        'Para filtrar cajones debes completar fecha inicio, fecha fin, hora inicio y hora fin.'
      );
      return;
    }

    setLoadingCajones(true);
    setCajonSeleccionado(null);

    try {
      const data = await getCajonesDisponiblesFiltradosService({
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
        hora_inicio: horaInicio,
        hora_fin: horaFin,
      });
      setCajonesMostrados(data);
      setCajonesVisible(true);
    } catch (error: any) {
      // Si falla el POST (ej. endpoint no disponible en producción),
      // mostramos todos los cajones disponibles como fallback
      console.log("POST filtrar falló, usando lista completa como fallback");
      setCajonesMostrados(todosLosCajones);
      setCajonesVisible(true);
      Alert.alert(
        'Aviso',
        'No se pudo filtrar por horario. Se muestran todos los cajones disponibles.'
      );
    } finally {
      setLoadingCajones(false);
    }
  };

  // ── Agregar invitado ──
  const agregarInvitado = () => {
    if (
      !nuevoInvitado.nombre.trim() ||
      !nuevoInvitado.correo.trim() ||
      !nuevoInvitado.empresa.trim() ||
      !nuevoInvitado.tipo_visitante.trim()
    ) {
      Alert.alert('Datos incompletos', 'Completa todos los campos del invitado.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(nuevoInvitado.correo)) {
      Alert.alert('Correo inválido', 'Ingresa un correo válido.');
      return;
    }
    setInvitados([...invitados, { ...nuevoInvitado }]);
    setNuevoInvitado({ nombre: '', correo: '', empresa: '', tipo_visitante: '' });
  };

  const eliminarInvitadoLocal = (index: number) => {
    const copia = [...invitados];
    copia.splice(index, 1);
    setInvitados(copia);
  };

  // ── Registrar cita ──
  const handleRegistrar = async () => {
    if (!motivo || !fechaInicio || !fechaFin || !horaInicio || !horaFin) {
      Alert.alert('Error', 'Completa todos los campos de la cita.');
      return;
    }
    if (!cajonSeleccionado) {
      Alert.alert('Cajón requerido', 'Selecciona un cajón disponible antes de guardar.');
      return;
    }

    const body = {
      motivo,
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
      hora_inicio: horaInicio,
      hora_fin: horaFin,
      estado_cita: estado,
      numero_invitados: invitados.length,
      invitados,
      id_cajon: cajonSeleccionado,
    };

    try {
      setLoading(true);
      const result = await registrarCitaService(body);
      Alert.alert('¡Éxito!', `Cita registrada.\nID: ${result.id_cita || 'N/A'}`);

      // Reset completo
      setMotivo('');
      setFechaInicio('');
      setFechaFin('');
      setHoraInicio('');
      setHoraFin('');
      setInvitados([]);
      setNuevoInvitado({ nombre: '', correo: '', empresa: '', tipo_visitante: '' });
      setCajonSeleccionado(null);
      setCajonesVisible(false);

      // Recargar cajones para reflejar el recién ocupado
      cargarCajonesIniciales();

    } catch (error: any) {
      const msg = error.message || 'No se pudo registrar la cita.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) return null;

  return (
    <View style={{ flex: 1, backgroundColor: '#FDFEFE' }}>
      <HeaderAdmin title="Registrar Cita" />

      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Nueva Cita</Text>

        <View style={styles.card}>

          {/* ── Motivo ── */}
          <Text style={styles.label}>Motivo</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. Reunión mensual"
            placeholderTextColor="#AAB7B8"
            value={motivo}
            onChangeText={setMotivo}
          />

          {/* ── Fechas ── */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Fecha Inicio</Text>
              <TouchableOpacity style={styles.input} onPress={() => setShowFechaInicioPicker(true)}>
                <Text style={{ color: fechaInicio ? '#2E4053' : '#AAB7B8' }}>
                  {fechaInicio || 'Seleccionar'}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Fecha Fin</Text>
              <TouchableOpacity style={styles.input} onPress={() => setShowFechaFinPicker(true)}>
                <Text style={{ color: fechaFin ? '#2E4053' : '#AAB7B8' }}>
                  {fechaFin || 'Seleccionar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── Horas ── */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Hora Inicio</Text>
              <TouchableOpacity style={styles.input} onPress={() => setShowHoraInicioPicker(true)}>
                <Text style={{ color: horaInicio ? '#2E4053' : '#AAB7B8' }}>
                  {horaInicio || '--:--'}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Hora Fin</Text>
              <TouchableOpacity style={styles.input} onPress={() => setShowHoraFinPicker(true)}>
                <Text style={{ color: horaFin ? '#2E4053' : '#AAB7B8' }}>
                  {horaFin || '--:--'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Pickers */}
          {showFechaInicioPicker && (
            <DateTimePicker mode="date" value={new Date()}
              onChange={(e, d) => handleDateChange(e, d, 'fi')} />
          )}
          {showFechaFinPicker && (
            <DateTimePicker mode="date" value={new Date()}
              onChange={(e, d) => handleDateChange(e, d, 'ff')} />
          )}
          {showHoraInicioPicker && (
            <DateTimePicker mode="time" value={new Date()} is24Hour
              onChange={(e, t) => handleTimeChange(e, t, 'hi')} />
          )}
          {showHoraFinPicker && (
            <DateTimePicker mode="time" value={new Date()} is24Hour
              onChange={(e, t) => handleTimeChange(e, t, 'hf')} />
          )}

          {/* ════════════════════════════════════════
              SECCIÓN CAJONES
          ════════════════════════════════════════ */}
          <Text style={styles.sectionLabel}>Cajón de Estacionamiento</Text>

          {/* Lista de cajones disponibles cargada al inicio */}
          {loadingCajones ? (
            <ActivityIndicator color="#6C9A8B" style={{ marginVertical: 10 }} />
          ) : cajonesYaCargados ? (
            <>
              {/* Indicador de estado */}
              <View style={styles.cajonInfoBox}>
                <MaterialIcons name="local-parking" size={16} color="#6C9A8B" />
                <Text style={styles.cajonInfoText}>
                  {todosLosCajones.length} cajón(es) disponible(s) en total
                </Text>
              </View>

              {/* Botón filtrar por fecha/hora */}
              <TouchableOpacity
                style={[styles.addBtn, { backgroundColor: '#2E4053', marginBottom: 8 }]}
                onPress={filtrarCajones}
                disabled={loadingCajones}
              >
                <MaterialIcons name="filter-list" size={18} color="#FFF" />
                <Text style={[styles.buttonText, { fontSize: 14, marginLeft: 6 }]}>
                  Filtrar por fecha y hora seleccionadas
                </Text>
              </TouchableOpacity>

              {/* Chips de cajones */}
              <Text style={{ fontFamily: 'Inter', color: '#888', fontSize: 12, marginBottom: 8 }}>
                {cajonesVisible
                  ? `Mostrando ${cajonesMostrados.length} cajón(es) libre(s) para el horario elegido:`
                  : 'Todos los cajones actualmente disponibles:'}
              </Text>

              {cajonesMostrados.length === 0 ? (
                <Text style={styles.noDisponible}>
                  ❌ No hay cajones libres para ese horario.
                </Text>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {cajonesMostrados.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      onPress={() => setCajonSeleccionado(c.id)}
                      style={[
                        styles.cajonChip,
                        cajonSeleccionado === c.id && styles.cajonChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.cajonChipText,
                          cajonSeleccionado === c.id && { color: '#FFF' },
                        ]}
                      >
                        #{c.numero_cajon}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Confirmación de cajón seleccionado */}
              {cajonSeleccionado && (
                <View style={styles.cajonSeleccionadoBox}>
                  <MaterialIcons name="check-circle" size={16} color="#27AE60" />
                  <Text style={styles.cajonSeleccionadoText}>
                    Cajón #{cajonesMostrados.find(c => c.id === cajonSeleccionado)?.numero_cajon} seleccionado
                  </Text>
                </View>
              )}
            </>
          ) : (
            <Text style={{ fontFamily: 'Inter', color: '#E74C3C', fontSize: 13 }}>
              No se pudieron cargar los cajones.
            </Text>
          )}

          {/* ════════════════════════════════════════
              SECCIÓN INVITADOS
          ════════════════════════════════════════ */}
          <Text style={styles.sectionLabel}>Agregar Invitados</Text>

          <View style={styles.invBox}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Nombre"
              placeholderTextColor="#AAB7B8"
              value={nuevoInvitado.nombre}
              onChangeText={(t) => setNuevoInvitado({ ...nuevoInvitado, nombre: t })}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Correo"
              placeholderTextColor="#AAB7B8"
              value={nuevoInvitado.correo}
              onChangeText={(t) => setNuevoInvitado({ ...nuevoInvitado, correo: t })}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>
          <View style={[styles.invBox, { marginTop: 5 }]}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Empresa"
              placeholderTextColor="#AAB7B8"
              value={nuevoInvitado.empresa}
              onChangeText={(t) => setNuevoInvitado({ ...nuevoInvitado, empresa: t })}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Tipo (Ej. Proveedor)"
              placeholderTextColor="#AAB7B8"
              value={nuevoInvitado.tipo_visitante}
              onChangeText={(t) => setNuevoInvitado({ ...nuevoInvitado, tipo_visitante: t })}
            />
          </View>

          <TouchableOpacity style={styles.addBtn} onPress={agregarInvitado}>
            <Text style={[styles.buttonText, { fontSize: 14 }]}>+ Añadir a la lista</Text>
          </TouchableOpacity>

          {invitados.length > 0 ? (
            invitados.map((inv, idx) => (
              <View key={idx} style={styles.invitadoItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.invitadoNombre}>
                    {idx + 1}. {inv.nombre}{' '}
                    <Text style={styles.invitadoTipo}>({inv.tipo_visitante})</Text>
                  </Text>
                  <Text style={styles.invitadoDetalle}>
                    {inv.correo} • {inv.empresa}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => eliminarInvitadoLocal(idx)} style={{ padding: 5 }}>
                  <MaterialIcons name="close" size={18} color="#E74C3C" />
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No hay invitados agregados aún.</Text>
          )}

          {/* ── Botón guardar ── */}
          <TouchableOpacity style={styles.button} onPress={handleRegistrar} disabled={loading}>
            {loading
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.buttonText}>GUARDAR CITA</Text>
            }
          </TouchableOpacity>

        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingTop: 20, paddingBottom: 60 },
  title: { fontFamily: 'Poppins-SemiBold', fontSize: 22, color: '#2E4053', marginBottom: 15 },
  card: {
    width: '90%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20,
    borderColor: '#AAB7B8', borderWidth: 1, shadowColor: '#000',
    shadowOpacity: 0.1, shadowRadius: 6, elevation: 3,
  },
  sectionLabel: {
    fontFamily: 'Inter', color: '#6C9A8B', marginTop: 20, marginBottom: 8,
    fontSize: 15, borderTopWidth: 1, borderTopColor: '#EEE', paddingTop: 12,
  },
  label: { fontFamily: 'Inter', color: '#2E4053', marginTop: 10, marginBottom: 4, fontSize: 14 },
  input: {
    backgroundColor: '#FDFEFE', borderRadius: 8, paddingHorizontal: 12, height: 44,
    borderColor: '#AAB7B8', borderWidth: 1, fontFamily: 'Inter', fontSize: 14,
    color: '#2E4053', justifyContent: 'center',
  },
  invBox: { flexDirection: 'row', gap: 8 },
  addBtn: {
    backgroundColor: '#34495E', paddingVertical: 10, borderRadius: 8,
    marginTop: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center',
  },
  button: {
    backgroundColor: '#6C9A8B', borderRadius: 10, alignItems: 'center',
    paddingVertical: 14, marginTop: 25,
  },
  buttonText: { color: '#FDFEFE', fontFamily: 'Poppins', fontWeight: '600', fontSize: 16 },
  cajonInfoBox: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#EAF5F1', padding: 8, borderRadius: 8, marginBottom: 8,
  },
  cajonInfoText: { fontFamily: 'Inter', color: '#6C9A8B', fontSize: 12 },
  cajonChip: {
    paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8,
    borderWidth: 2, borderColor: '#AAB7B8', backgroundColor: '#FDFEFE',
  },
  cajonChipSelected: { backgroundColor: '#6C9A8B', borderColor: '#6C9A8B' },
  cajonChipText: { fontFamily: 'Poppins-SemiBold', color: '#2E4053', fontSize: 13 },
  cajonSeleccionadoBox: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 10, backgroundColor: '#EAF5F1', padding: 8,
    borderRadius: 8, borderLeftWidth: 3, borderLeftColor: '#27AE60',
  },
  cajonSeleccionadoText: { fontFamily: 'Poppins-SemiBold', color: '#27AE60', fontSize: 13 },
  noDisponible: { color: '#E74C3C', fontFamily: 'Inter', fontSize: 13, textAlign: 'center', marginTop: 5 },
  invitadoItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 5, backgroundColor: '#F4F6F6', padding: 10, borderRadius: 6, marginTop: 6,
  },
  invitadoNombre: { fontFamily: 'Poppins-SemiBold', color: '#2E4053', fontSize: 13 },
  invitadoTipo: { fontWeight: 'normal', fontFamily: 'Inter', fontSize: 12 },
  invitadoDetalle: { fontFamily: 'Inter', color: '#777', fontSize: 11 },
  emptyText: {
    fontFamily: 'Inter', color: '#AAA', fontSize: 12,
    fontStyle: 'italic', textAlign: 'center', padding: 10,
  },
});

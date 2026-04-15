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

// Componentes y Servicios originales
import HeaderAdmin from '../../components/HeaderJucas'; 
import { registrarCitaService } from '../../services/citasServiceJuca';
// Nuevos servicios de cajones
import {
  getCajonesDisponiblesService,
  getCajonesDisponiblesFiltradosService,
} from '../../services/cajonesService';

export default function CitasAdmin() {
  // --- Campos Cita ---
  const [motivo, setMotivo] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [horaInicio, setHoraInicio] = useState('');
  const [horaFin, setHoraFin] = useState('');
  const [estado, setEstado] = useState('Confirmada');

  // --- Cajones (Nueva Lógica) ---
  const [todosLosCajones, setTodosLosCajones] = useState<any[]>([]);
  const [cajonesMostrados, setCajonesMostrados] = useState<any[]>([]);
  const [cajonSeleccionado, setCajonSeleccionado] = useState<number | null>(null);
  const [loadingCajones, setLoadingCajones] = useState(false);
  const [cajonesYaCargados, setCajonesYaCargados] = useState(false);
  const [cajonesVisible, setCajonesVisible] = useState(false);

  // --- Invitados ---
  const [invitados, setInvitados] = useState<any[]>([]);
  const [nuevoInvitado, setNuevoInvitado] = useState({ nombre: '', correo: '', empresa: '', tipo_visitante: '' });

  const [loading, setLoading] = useState(false);

  // --- Pickers visibles ---
  const [showFechaInicioPicker, setShowFechaInicioPicker] = useState(false);
  const [showFechaFinPicker, setShowFechaFinPicker] = useState(false);
  const [showHoraInicioPicker, setShowHoraInicioPicker] = useState(false);
  const [showHoraFinPicker, setShowHoraFinPicker] = useState(false);

  const [fontsLoaded] = useFonts({
    Poppins: require('../../assets/fonts/Poppins/Poppins-Regular.ttf'),
    'Poppins-SemiBold': require('../../assets/fonts/Poppins/Poppins-SemiBold.ttf'),
    Inter: require('../../assets/fonts/Inter/Inter_28pt-Regular.ttf'),
  });

  // Cargar cajones al montar el componente
  useEffect(() => {
    cargarCajonesIniciales();
  }, []);

  const cargarCajonesIniciales = async () => {
    setLoadingCajones(true);
    try {
      const data = await getCajonesDisponiblesService();
      setTodosLosCajones(data);
      setCajonesMostrados(data);
      setCajonesYaCargados(true);
    } catch (error) {
      console.log("Error cargando cajones:", error);
    } finally {
      setLoadingCajones(false);
    }
  };

  if (!fontsLoaded) return null;

  // --- LÓGICA PICKERS ---
  const handleDateChange = (event: any, selectedDate?: Date, type?: 'fi' | 'ff') => {
    if (Platform.OS === 'android') {
      if (type === 'fi') setShowFechaInicioPicker(false);
      if (type === 'ff') setShowFechaFinPicker(false);
    }
    if (event.type === "set" && selectedDate) {
      const fecha = selectedDate.toISOString().split("T")[0];
      if (type === 'fi') setFechaInicio(fecha);
      if (type === 'ff') setFechaFin(fecha);
      // Resetear cajón si cambia la fecha
      setCajonSeleccionado(null);
    }
  };

  const handleTimeChange = (event: any, selectedDate?: Date, type?: 'hi' | 'hf') => {
    if (Platform.OS === 'android') {
      if (type === 'hi') setShowHoraInicioPicker(false);
      if (type === 'hf') setShowHoraFinPicker(false);
    }
    if (event.type === "set" && selectedDate) {
      const hora = selectedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      if (type === 'hi') setHoraInicio(hora);
      if (type === 'hf') setHoraFin(hora);
      // Resetear cajón si cambia la hora
      setCajonSeleccionado(null);
    }
  };

  // --- Filtrar Cajones ---
  const filtrarCajones = async () => {
    if (!fechaInicio || !fechaFin || !horaInicio || !horaFin) {
      Alert.alert('Atención', 'Selecciona fechas y horas primero.');
      return;
    }
    setLoadingCajones(true);
    try {
      const data = await getCajonesDisponiblesFiltradosService({
        fecha_inicio: fechaInicio, fecha_fin: fechaFin,
        hora_inicio: horaInicio, hora_fin: horaFin,
      });
      setCajonesMostrados(data);
      setCajonesVisible(true);
    } catch (error) {
      setCajonesMostrados(todosLosCajones);
      setCajonesVisible(true);
      Alert.alert('Aviso', 'Se muestran todos los disponibles.');
    } finally {
      setLoadingCajones(false);
    }
  };

  // --- Gestión Invitados ---
  const agregarInvitado = () => {
    if (!nuevoInvitado.nombre.trim() || !nuevoInvitado.correo.trim() || !nuevoInvitado.empresa.trim() || !nuevoInvitado.tipo_visitante.trim()) {
      Alert.alert("Datos incompletos", "Completa todos los campos del invitado.");
      return;
    }
    setInvitados([...invitados, { ...nuevoInvitado }]);
    setNuevoInvitado({ nombre: '', correo: '', empresa: '', tipo_visitante: '' });
  };

  const eliminarInvitadoLocal = (index: number) => {
    const nuevos = [...invitados];
    nuevos.splice(index, 1);
    setInvitados(nuevos);
  };

  // --- Registrar Cita ---
  const handleRegistrar = async () => {
    if (!motivo || !fechaInicio || !fechaFin || !horaInicio || !horaFin || !cajonSeleccionado) {
      Alert.alert('Error', 'Completa todos los campos y selecciona un cajón.');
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
      invitados: invitados,
      id_cajon: cajonSeleccionado
    };

    try {
      setLoading(true);
      const result = await registrarCitaService(body);
      Alert.alert('¡Éxito!', `Cita registrada correctamente.`);
      
      // Reset
      setMotivo(''); setFechaInicio(''); setFechaFin('');
      setHoraInicio(''); setHoraFin(''); setInvitados([]);
      setCajonSeleccionado(null); setCajonesVisible(false);
      cargarCajonesIniciales();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Error al registrar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FDFEFE' }}>
      <HeaderAdmin title="Registrar Cita" />

      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Nueva Cita</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Motivo</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. Reunión mensual"
            value={motivo}
            onChangeText={setMotivo}
          />

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Fecha Inicio</Text>
              <TouchableOpacity style={styles.input} onPress={() => setShowFechaInicioPicker(true)}>
                <Text style={{ color: fechaInicio ? '#2E4053' : '#AAB7B8' }}>{fechaInicio || 'Seleccionar'}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Fecha Fin</Text>
              <TouchableOpacity style={styles.input} onPress={() => setShowFechaFinPicker(true)}>
                <Text style={{ color: fechaFin ? '#2E4053' : '#AAB7B8' }}>{fechaFin || 'Seleccionar'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Hora Inicio</Text>
              <TouchableOpacity style={styles.input} onPress={() => setShowHoraInicioPicker(true)}>
                <Text style={{ color: horaInicio ? '#2E4053' : '#AAB7B8' }}>{horaInicio || '--:--'}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Hora Fin</Text>
              <TouchableOpacity style={styles.input} onPress={() => setShowHoraFinPicker(true)}>
                <Text style={{ color: horaFin ? '#2E4053' : '#AAB7B8' }}>{horaFin || '--:--'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* DateTimePickers (Igual que antes) */}
          {showFechaInicioPicker && <DateTimePicker mode="date" value={new Date()} onChange={(e, d) => handleDateChange(e, d, 'fi')} />}
          {showFechaFinPicker && <DateTimePicker mode="date" value={new Date()} onChange={(e, d) => handleDateChange(e, d, 'ff')} />}
          {showHoraInicioPicker && <DateTimePicker mode="time" value={new Date()} is24Hour={true} onChange={(e, t) => handleTimeChange(e, t, 'hi')} />}
          {showHoraFinPicker && <DateTimePicker mode="time" value={new Date()} is24Hour={true} onChange={(e, t) => handleTimeChange(e, t, 'hf')} />}

          {/* SECCIÓN CAJONES */}
          <Text style={styles.sectionLabel}>Estacionamiento</Text>
          {loadingCajones ? (
            <ActivityIndicator color="#6C9A8B" style={{ marginVertical: 10 }} />
          ) : (
            <>
              <TouchableOpacity style={[styles.filterBtn]} onPress={filtrarCajones}>
                <MaterialIcons name="filter-list" size={18} color="#FFF" />
                <Text style={styles.filterBtnText}> Filtrar Disponibilidad</Text>
              </TouchableOpacity>

              <View style={styles.chipsContainer}>
                {cajonesMostrados.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setCajonSeleccionado(c.id)}
                    style={[styles.cajonChip, cajonSeleccionado === c.id && styles.cajonChipSelected]}
                  >
                    <Text style={[styles.cajonChipText, cajonSeleccionado === c.id && { color: '#FFF' }]}>#{c.numero_cajon}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {/* SECCIÓN INVITADOS */}
          <Text style={styles.sectionLabel}>Invitados</Text>
          <View style={styles.invBox}>
            <TextInput style={[styles.input, { flex: 1 }]} placeholder="Nombre" value={nuevoInvitado.nombre} onChangeText={(t) => setNuevoInvitado({ ...nuevoInvitado, nombre: t })} />
            <TextInput style={[styles.input, { flex: 1 }]} placeholder="Correo" value={nuevoInvitado.correo} onChangeText={(t) => setNuevoInvitado({ ...nuevoInvitado, correo: t })} />
          </View>
          <View style={[styles.invBox, { marginTop: 5 }]}>
            <TextInput style={[styles.input, { flex: 1 }]} placeholder="Empresa" value={nuevoInvitado.empresa} onChangeText={(t) => setNuevoInvitado({ ...nuevoInvitado, empresa: t })} />
            <TextInput style={[styles.input, { flex: 1 }]} placeholder="Tipo" value={nuevoInvitado.tipo_visitante} onChangeText={(t) => setNuevoInvitado({ ...nuevoInvitado, tipo_visitante: t })} />
          </View>

          <TouchableOpacity style={styles.addBtn} onPress={agregarInvitado}>
            <Text style={styles.buttonText}>+ Añadir a la lista</Text>
          </TouchableOpacity>

          {invitados.map((inv, idx) => (
            <View key={idx} style={styles.invitadoItem}>
              <Text style={{ flex: 1, fontSize: 12 }}>{inv.nombre} ({inv.empresa})</Text>
              <TouchableOpacity onPress={() => eliminarInvitadoLocal(idx)}>
                <MaterialIcons name="close" size={18} color="#E74C3C" />
              </TouchableOpacity>
            </View>
          ))}

          <TouchableOpacity style={styles.button} onPress={handleRegistrar} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>GUARDAR CITA</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingTop: 20, paddingBottom: 60 },
  title: { fontFamily: 'Poppins-SemiBold', fontSize: 22, color: '#2E4053', marginBottom: 15 },
  card: { width: '90%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20, borderColor: '#AAB7B8', borderWidth: 1, elevation: 3 },
  label: { fontFamily: 'Inter', color: '#2E4053', marginTop: 10, fontSize: 14 },
  sectionLabel: { fontFamily: 'Inter', color: '#6C9A8B', marginTop: 20, fontSize: 16, borderTopWidth: 1, borderTopColor: '#EEE', paddingTop: 10, marginBottom: 10 },
  input: { backgroundColor: '#FDFEFE', borderRadius: 8, paddingHorizontal: 12, height: 44, borderColor: '#AAB7B8', borderWidth: 1, marginTop: 5, justifyContent: 'center' },
  invBox: { flexDirection: "row", gap: 8 },
  addBtn: { backgroundColor: '#34495E', paddingVertical: 10, borderRadius: 8, marginTop: 10, alignItems: "center" },
  filterBtn: { backgroundColor: '#2E4053', padding: 10, borderRadius: 8, flexDirection: 'row', justifyContent: 'center', marginBottom: 10 },
  filterBtnText: { color: 'white', fontFamily: 'Poppins-SemiBold', fontSize: 12 },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  cajonChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#6C9A8B' },
  cajonChipSelected: { backgroundColor: '#6C9A8B' },
  cajonChipText: { fontSize: 12, color: '#6C9A8B', fontWeight: 'bold' },
  invitadoItem: { flexDirection: 'row', backgroundColor: '#F4F6F6', padding: 8, borderRadius: 6, marginTop: 5, alignItems: 'center' },
  button: { backgroundColor: '#6C9A8B', borderRadius: 10, alignItems: 'center', paddingVertical: 14, marginTop: 25 },
  buttonText: { color: '#FDFEFE', fontFamily: 'Poppins-SemiBold', fontSize: 14 },
});
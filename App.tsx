import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  PermissionsAndroid,
  Platform,
  FlatList,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, useCameraDevices } from 'react-native-vision-camera';
import axios from 'axios';

function App() {
  const devices = useCameraDevices();
  const device = devices.back;
  const [hasPermission, setHasPermission] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [product, setProduct] = useState<any>(null);
  const [locationEdit, setLocationEdit] = useState('');
  const [quantityEdit, setQuantityEdit] = useState('');

  const onCloseModal = () => {
    setShowModal(false);
    setManualInput('');
    setProduct(null);
    setLocationEdit('');
    setQuantityEdit('');
  };

  useEffect(() => {
    const requestPermission = async () => {
      const permission =
        Platform.OS === 'android'
          ? await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA)
          : await Camera.requestCameraPermission();
// @ts-ignore
      setHasPermission(permission === 'authorized' || permission === PermissionsAndroid.RESULTS.GRANTED);
    };

    requestPermission();
  }, []);

  const handleScanComplete = (productName: string) => {
    setHistory((prev) => [productName, ...prev].slice(0, 10));
    setShowCamera(false);
  };

  const handleManualSearch = async () => {
    if (!manualInput.trim()) return;

    try {
      const response = await axios.get(`http://10.0.2.2:5009/api/product/get-product`, {
        params: { productName: manualInput },
      });
      const data = response.data;

      setProduct(data);
      setLocationEdit(data.location);
      setQuantityEdit(data.quantity.toString());
      setHistory((prev) => [manualInput, ...prev].slice(0, 10));
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        setProduct({ name: 'Ikke fundet', location: '', quantity: 0 });
      } else {
        setProduct({ name: 'Fejl ved søgning', location: '', quantity: 0 });
      }
    }
  };

  const openHistoryItem = async (name: string) => {
    setShowModal(true);
    setManualInput(name);
    try {
      const response = await axios.get(`http://10.0.2.2:5009/api/product/get-product`, {
        params: { productName: name },
      });
      const data = response.data;
      setProduct(data);
      setLocationEdit(data.location);
      setQuantityEdit(data.quantity.toString());
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        setProduct({ name: 'Ikke fundet', location: '', quantity: 0 });
      } else {
        setProduct({ name: 'Fejl ved søgning', location: '', quantity: 0 });
      }
    }
  };

  const handleSaveEdits = async () => {
    if (!product || !locationEdit.trim() || !quantityEdit.trim()) return;

    try {
      const payload = {
        name: product.name,
        location: locationEdit,
        quantity: parseInt(quantityEdit, 10),
      };

      const response = await axios.put(`http://10.0.2.2:5009/api/product/update-product`, payload);

      if (response.status === 200) {
        Alert.alert('Produkt opdateret', 'Produktet er blevet opdateret!');
        onCloseModal();
      }
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        Alert.alert('Ikke fundet', 'Varen blev ikke fundet.');
      } else {
        console.error('Error updating product:', error);
        Alert.alert('Fejl', 'Kunne ikke opdatere produktet.');
      }
    }
  };

  if (showCamera && device != null && hasPermission) {
    return (
      <SafeAreaView style={styles.cameraContainer}>
        <Camera style={StyleSheet.absoluteFill} device={device} isActive={true} />
        <TouchableOpacity style={styles.backButton} onPress={() => handleScanComplete('Sample Product')}>
          <Text style={styles.backText}>Finish Scan</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1E1E1E" />

      <View style={styles.header}>
        <Text style={styles.headerText}>Scan vare</Text>
      </View>

      <View style={styles.content}>
        {/* Start Scan Button */}
        <TouchableOpacity style={styles.button} onPress={() => setShowCamera(true)}>
          <Text style={styles.buttonText}>Start Scan</Text>
        </TouchableOpacity>

        {/* Divider */}
        <View style={styles.dividerContainer}>
          <View style={styles.line} />
          <Text style={styles.dividerText}>ELLER</Text>
          <View style={styles.line} />
        </View>

        {/* Open Modal Button */}
        <TouchableOpacity
          style={[styles.button, { backgroundColor: '#43A047' }]}
          onPress={() => setShowModal(true)}
        >
          <Text style={styles.buttonText}>Søg manuelt</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Scans */}
      <View style={styles.historyContainer}>
        <Text style={styles.historyTitle}>Historik</Text>
        {history.length === 0 ? (
          <Text style={styles.noHistory}>Ingen vare scannet endnu.</Text>
        ) : (
          <FlatList
            data={history}
            keyExtractor={(item, index) => index.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.historyItem} onPress={() => openHistoryItem(item)}>
                <Text style={styles.historyText}>{item}</Text>
              </TouchableOpacity>
            )}
            style={styles.historyList}
            showsVerticalScrollIndicator={true}
          />
        )}
      </View>

      {/* Modal for manual search and history */}
      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Søg produkt</Text>

            {/* Search input */}
            <TextInput
              style={styles.textInput}
              placeholder="Indtast produktnavn"
              placeholderTextColor="#888"
              value={manualInput}
              onChangeText={setManualInput}
            />

            <TouchableOpacity style={[styles.button, { marginTop: 12 }]} onPress={handleManualSearch}>
              <Text style={styles.buttonText}>Søg</Text>
            </TouchableOpacity>

            {/* Show product if found */}
            {product && (
              <View style={{ marginTop: 20, width: '100%' }}>
                <Text style={styles.modalProductText}>Produkt: {product.name}</Text>

                {/* Show inputs only if product is valid */}
                {product.name !== 'Ikke fundet' && product.name !== 'Fejl ved søgning' && (
                  <>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Placering"
                      placeholderTextColor="#888"
                      value={locationEdit}
                      onChangeText={setLocationEdit}
                    />
                    <TextInput
                      style={[styles.textInput, { marginTop: 10 }]}
                      placeholder="Antal"
                      placeholderTextColor="#888"
                      keyboardType="numeric"
                      value={quantityEdit}
                      onChangeText={setQuantityEdit}
                    />
                    <TouchableOpacity style={[styles.button, { marginTop: 12 }]} onPress={handleSaveEdits}>
                      <Text style={styles.buttonText}>Gem ændringer</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}

            <TouchableOpacity
              style={[styles.button, { marginTop: 20, backgroundColor: '#B71C1C' }]}
              onPress={onCloseModal}
            >
              <Text style={styles.buttonText}>Luk</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  header: {
    height: 60,
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  headerText: { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  button: {
    backgroundColor: '#1E88E5',
    paddingVertical: 16,
    paddingHorizontal: 36,
    borderRadius: 14,
    elevation: 6,
  },
  buttonText: { color: '#FFFFFF', fontSize: 20, fontWeight: '600' },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 20, width: '80%' },
  line: { flex: 1, height: 1, backgroundColor: '#555' },
  dividerText: { marginHorizontal: 10, color: '#888', fontSize: 16, fontWeight: '600' },
  historyContainer: { paddingHorizontal: 20, paddingBottom: 20 },
  historyList: { maxHeight: 200 },
  historyTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '600', marginBottom: 8 },
  noHistory: { color: '#888', fontSize: 14 },
  historyItem: { backgroundColor: '#1E1E1E', padding: 12, borderRadius: 8, marginBottom: 8 },
  historyText: { color: '#FFFFFF', fontSize: 16 },
  cameraContainer: { flex: 1, backgroundColor: 'black' },
  backButton: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    backgroundColor: '#1E88E5',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backText: { color: 'white', fontSize: 18 },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  textInput: {
    width: '100%',
    backgroundColor: '#2A2A2A',
    color: '#FFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#555',
    fontSize: 16,
    marginTop: 10,
  },
  modalProductText: { color: '#FFF', fontSize: 16, marginBottom: 10 },
});

export default App;

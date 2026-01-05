import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../services/crop_api_service.dart';
import '../services/advisor_service.dart';
import '../services/onboarding_storage_service.dart';

class PestDetectionProvider with ChangeNotifier {
  final CropApiService _apiService = CropApiService();
  final AdvisorService _advisorService = AdvisorService();
  final OnboardingStorageService _storageService = OnboardingStorageService();
  final ImagePicker _imagePicker = ImagePicker();

  bool _isLoading = false;
  bool _isLoadingPestInfo = false;
  String? _errorMessage;
  String? _detectedPest;
  double? _confidence;
  File? _selectedImage;
  Map<String, dynamic>? _pestInformation;

  bool get isLoading => _isLoading;
  bool get isLoadingPestInfo => _isLoadingPestInfo;
  String? get errorMessage => _errorMessage;
  String? get detectedPest => _detectedPest;
  double? get confidence => _confidence;
  File? get selectedImage => _selectedImage;
  Map<String, dynamic>? get pestInformation => _pestInformation;

  Future<void> pickImage(ImageSource source) async {
    try {
      final pickedFile = await _imagePicker.pickImage(source: source);
      if (pickedFile != null) {
        _selectedImage = File(pickedFile.path);
        clearResults();
        notifyListeners();
      }
    } catch (e) {
      _errorMessage = 'Failed to pick image: $e';
      notifyListeners();
    }
  }

  Future<void> detectPest() async {
    if (_selectedImage == null) {
      _errorMessage = 'Please select an image first';
      notifyListeners();
      return;
    }

    _isLoading = true;
    _errorMessage = null;
    _detectedPest = null;
    _confidence = null;
    _pestInformation = null;
    notifyListeners();

    try {
      final response = await _apiService.predictPest(_selectedImage!);
      _detectedPest = response['pest'];
      _confidence = response['confidence'];

      if (_detectedPest != null && _detectedPest!.isNotEmpty) {
        await _getPestInformation(_detectedPest!);
      }
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> _getPestInformation(String pestName) async {
    _isLoadingPestInfo = true;
    notifyListeners();

    try {
      final userData = await _storageService.getOnboardingData();
      print('Retrieved user data: ${userData.isNotEmpty ? 'Yes' : 'No'}');

      print('Calling Advisor service for pest: $pestName');

      _pestInformation = await _advisorService.getPestInfo(
        pestName: pestName,
        userContext: userData.toString(),
      );
    } catch (e) {
      print('Error getting pest information from Advisor: $e');
      _pestInformation = {
        'pest_name': pestName,
        'description':
            'Unable to fetch detailed information at the moment. Error: $e. Please consult with local agricultural experts.',
        'error': true,
      };
    } finally {
      _isLoadingPestInfo = false;
      notifyListeners();
    }
  }

  void clearResults() {
    _detectedPest = null;
    _confidence = null;
    _errorMessage = null;
    _pestInformation = null;
    notifyListeners();
  }

  void clearImage() {
    _selectedImage = null;
    clearResults();
  }

  Future<void> refreshPestInformation() async {
    if (_detectedPest != null && _detectedPest!.isNotEmpty) {
      await _getPestInformation(_detectedPest!);
    }
  }
}

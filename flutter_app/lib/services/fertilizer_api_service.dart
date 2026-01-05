import 'dart:convert';
import 'package:http/http.dart' as http;
import '../utils/constants.dart';

class FertilizerApiService {
  static const String _baseUrl = AppConstants.baseUrl;

  Map<String, dynamic> _getFallbackRecommendation({
    required String soilType,
    required String cropType,
    required double temperature,
    required double humidity,
    required double moisture,
    required double nitrogen,
    required double potassium,
    required double phosphorous,
  }) {
    String recommendedFertilizer = 'Urea';

    if (soilType.toLowerCase() == 'clayey') {
      if (cropType.toLowerCase() == 'paddy') {
        recommendedFertilizer = 'DAP';
      } else if (cropType.toLowerCase() == 'wheat') {
        recommendedFertilizer = 'NPK';
      }
    } else if (soilType.toLowerCase() == 'sandy') {
      if (nitrogen < 20) {
        recommendedFertilizer = 'Urea';
      } else {
        recommendedFertilizer = 'Potash';
      }
    } else if (soilType.toLowerCase() == 'loamy') {
      if (phosphorous < 30) {
        recommendedFertilizer = 'Superphosphate';
      } else {
        recommendedFertilizer = 'NPK';
      }
    }

    if (nitrogen < 25) {
      recommendedFertilizer = 'Urea';
    } else if (phosphorous < 35) {
      recommendedFertilizer = 'DAP';
    } else if (potassium < 40) {
      recommendedFertilizer = 'MOP';
    }

    return {
      'recommended_fertilizer': recommendedFertilizer,
      'confidence': 0.75,
      'method': 'fallback_algorithm',
      'note':
          'This is a fallback recommendation due to service unavailability. Please verify with local agricultural experts.',
    };
  }

  Future<Map<String, dynamic>> recommendFertilizer({
    required String soilType,
    required String cropType,
    required double temperature,
    required double humidity,
    required double moisture,
    required double nitrogen,
    required double potassium,
    required double phosphorous,
  }) async {
    try {
      final url = Uri.parse(
        '$_baseUrl/predictions/fertilizer-recommendation?n=$nitrogen&p=$phosphorous&k=$potassium&crop=$cropType',
      );

      final response = await http.get(
        url,
        headers: {'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);


        final fertilizers = data['recommended_fertilizers'];
        String recommendedFertilizer = 'NPK';
        if (fertilizers is List && fertilizers.isNotEmpty) {
          recommendedFertilizer = fertilizers.first.toString();
        } else if (data['recommended_fertilizer'] != null) {
          recommendedFertilizer = data['recommended_fertilizer'].toString();
        }
        return {
          'recommended_fertilizer': recommendedFertilizer,
          'all_fertilizers': fertilizers ?? [],
          'soil_status': data['soil_status_summary'] ?? '',
          'application_tip': data['application_tip'] ?? '',
          'confidence': 0.9,
          'method': 'api',
        };
      } else {
        throw Exception('HTTP ${response.statusCode}: ${response.body}');
      }
    } catch (e) {
      print('Fertilizer API error: $e');
      return _getFallbackRecommendation(
        soilType: soilType,
        cropType: cropType,
        temperature: temperature,
        humidity: humidity,
        moisture: moisture,
        nitrogen: nitrogen,
        potassium: potassium,
        phosphorous: phosphorous,
      );
    }
  }
}

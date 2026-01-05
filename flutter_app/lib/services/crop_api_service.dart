import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import '../utils/constants.dart';
import 'auth_service.dart';

class CropApiService {
  final AuthService _authService = AuthService();

  Future<Map<String, String>> _getHeaders() async {
    final token = await _authService.getIdToken();
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }


  double _parseConfidence(dynamic confidence) {
    if (confidence == null) return 0.95;
    if (confidence is num) return confidence.toDouble();
    if (confidence is String) {

      final cleaned = confidence.replaceAll('%', '').trim();
      final parsed = double.tryParse(cleaned);
      if (parsed != null) {
        return parsed > 1 ? parsed / 100 : parsed;
      }
    }
    return 0.95;
  }

  Map<String, dynamic> _getFallbackRecommendation({
    required int n,
    required int p,
    required int k,
    required double temperature,
    required double humidity,
    required double ph,
    required double rainfall,
  }) {
    String recommendedCrop = 'Rice';

    if (temperature >= 20 && temperature <= 30) {
      if (rainfall > 150) {
        recommendedCrop = 'Rice';
      } else if (n > 50 && p > 30) {
        recommendedCrop = 'Wheat';
      } else if (k > 40) {
        recommendedCrop = 'Sugarcane';
      }
    } else if (temperature >= 15 && temperature < 20) {
      if (rainfall > 100) {
        recommendedCrop = 'Wheat';
      } else {
        recommendedCrop = 'Barley';
      }
    } else if (temperature > 30) {
      if (humidity > 60 && rainfall > 200) {
        recommendedCrop = 'Rice';
      } else {
        recommendedCrop = 'Cotton';
      }
    }

    if (ph < 5.5) {
      if (recommendedCrop == 'Rice') {
        recommendedCrop = 'Rice';
      }
    } else if (ph > 8.0) {
      recommendedCrop = 'Barley';
    }

    if (n > 80 && p > 50 && k > 60) {
      recommendedCrop = 'Sugarcane';
    } else if (n < 30) {
      recommendedCrop = 'Pulses';
    }

    return {
      'recommended_crop': recommendedCrop,
      'confidence': 0.75,
      'method': 'fallback_algorithm',
      'note':
          'This is a fallback recommendation due to service unavailability. Please verify with local agricultural experts.',
    };
  }

  Future<Map<String, dynamic>> recommendCrop({
    required int n,
    required int p,
    required int k,
    required double temperature,
    required double humidity,
    required double ph,
    required double rainfall,
    String? location,
  }) async {
    try {
      final url = Uri.parse(
        '${AppConstants.baseUrl}/predictions/crop-recommendation?n=$n&p=$p&k=$k&ph=$ph&r=$rainfall&t=$temperature&loc=${location ?? 'India'}',
      );

      final headers = await _getHeaders();
      final response = await http.get(url, headers: headers);

      if (response.statusCode == 200) {
        final responseData = jsonDecode(response.body);



        if (responseData is Map<String, dynamic>) {
          final crops = responseData['recommended_crops'];
          if (crops is List && crops.isNotEmpty) {
            responseData['recommended_crop'] = crops.first;
          }
        }
        return responseData;
      } else {
        print('Crop API returned status ${response.statusCode}');
        return _getFallbackRecommendation(
          n: n,
          p: p,
          k: k,
          temperature: temperature,
          humidity: humidity,
          ph: ph,
          rainfall: rainfall,
        );
      }
    } catch (e) {
      print('Network error accessing Crop API: $e');
      return _getFallbackRecommendation(
        n: n,
        p: p,
        k: k,
        temperature: temperature,
        humidity: humidity,
        ph: ph,
        rainfall: rainfall,
      );
    }
  }

  Future<Map<String, dynamic>> predictYield({
    required String crop,
    required String landArea,
    required String landUnit,
    required String weatherOutlook,
    String? state,
    String? district,
    String? season,
    double? area,
    int? year,
  }) async {
    try {
      final url = Uri.parse(
        '${AppConstants.baseUrl}/predictions/yield-prediction?crop=$crop&landArea=$landArea&landUnit=$landUnit&weatherOutlook=$weatherOutlook',
      );

      final headers = await _getHeaders();
      final response = await http.get(url, headers: headers);

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception('Failed to predict yield: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Network error: $e');
    }
  }

  Future<Map<String, dynamic>> predictDisease(
    File imageFile, {
    double? lat,
    double? long,
  }) async {
    try {
      final token = await _authService.getIdToken();
      final url = Uri.parse(
        '${AppConstants.baseUrl}/predictions/disease-detection',
      );

      final request = http.MultipartRequest('POST', url);
      if (token != null) {
        request.headers['Authorization'] = 'Bearer $token';
      }

      request.files.add(
        await http.MultipartFile.fromPath(
          'image',
          imageFile.path,
          contentType: MediaType('image', 'jpeg'),
        ),
      );

      if (lat != null) request.fields['lat'] = lat.toString();
      if (long != null) request.fields['long'] = long.toString();

      final response = await request.send();
      final responseBody = await response.stream.bytesToString();

      if (response.statusCode == 200) {
        final responseData = jsonDecode(responseBody);


        return {
          'final_prediction':
              responseData['diagnosis'] ??
              responseData['disease'] ??
              responseData['final_prediction'],
          'confidence': _parseConfidence(responseData['confidence']),
          'treatment': responseData['cure'] ?? responseData['treatment'],
          'visual_symptoms': responseData['visual_symptoms'],
        };
      } else {
        throw Exception('Failed to detect disease: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Network error: $e');
    }
  }

  Future<Map<String, dynamic>> predictPest(
    File imageFile, {
    double? lat,
    double? long,
  }) async {
    try {
      final token = await _authService.getIdToken();
      final url = Uri.parse(
        '${AppConstants.baseUrl}/predictions/pest-detection',
      );

      final request = http.MultipartRequest('POST', url);
      if (token != null) {
        request.headers['Authorization'] = 'Bearer $token';
      }

      request.files.add(
        await http.MultipartFile.fromPath(
          'image',
          imageFile.path,
          contentType: MediaType('image', 'jpeg'),
        ),
      );

      if (lat != null) request.fields['lat'] = lat.toString();
      if (long != null) request.fields['long'] = long.toString();

      final response = await request.send();
      final responseBody = await response.stream.bytesToString();

      if (response.statusCode == 200) {
        final responseData = jsonDecode(responseBody);


        return {
          'pest':
              responseData['pest_name'] ??
              responseData['pest'] ??
              responseData['prediction'],
          'confidence': 0.95,
          'damage_type': responseData['damage_type'],
          'prevention': responseData['prevention'],
          'solution': responseData['solution'],
        };
      } else {
        throw Exception('Failed to detect pest: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Network error: $e');
    }
  }
}

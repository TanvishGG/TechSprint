import 'dart:convert';
import 'package:http/http.dart' as http;
import '../utils/constants.dart';
import 'auth_service.dart';

class AdvisorService {
  final AuthService _authService = AuthService();

  Future<dynamic> _post(String endpoint, Map<String, dynamic> body) async {
    try {
      final token = await _authService.getIdToken();
      final url = Uri.parse('${AppConstants.baseUrl}/advisor$endpoint');

      final response = await http.post(
        url,
        headers: {
          'Content-Type': 'application/json',
          if (token != null) 'Authorization': 'Bearer $token',
        },
        body: jsonEncode(body),
      );

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception('API call failed: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error calling advisor service: $e');
    }
  }

  Future<List<dynamic>> getNewTechnologies({
    String? crop,
    String? location,
    String? farmSize,
  }) async {
    final response = await _post('/new-tech', {
      if (crop != null) 'crop': crop,
      if (location != null) 'location': location,
      if (farmSize != null) 'farmSize': farmSize,
    });
    return response as List<dynamic>;
  }

  Future<Map<String, dynamic>> getFarmCareAdvice({
    String? action,
    String? type,
    Map<String, dynamic>? details,
  }) async {
    final response = await _post('/farm-care', {
      if (action != null) 'action': action,
      if (type != null) 'type': type,
      if (details != null) 'details': details,
    });
    return response as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getCropJustification({
    required String recommendedCrop,
    required double n,
    required double p,
    required double k,
    required double temperature,
    required double humidity,
    required double ph,
    required double rainfall,
  }) async {
    final response = await _post('/crop-justification', {
      'recommendedCrop': recommendedCrop,
      'n': n,
      'p': p,
      'k': k,
      'temperature': temperature,
      'humidity': humidity,
      'ph': ph,
      'rainfall': rainfall,
    });
    return response as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getMarketAnalysis({
    required String crop,
    required String state,
    required String district,
    required String predictedYield,
    required String area,
    required String season,
    required String year,
  }) async {
    final response = await _post('/market-analysis', {
      'crop': crop,
      'state': state,
      'district': district,
      'predictedYield': predictedYield,
      'area': area,
      'season': season,
      'year': year,
    });
    return response as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getPestInfo({
    required String pestName,
    String? userContext,
  }) async {
    final response = await _post('/pest-info', {
      'pestName': pestName,
      if (userContext != null) 'userContext': userContext,
    });
    return response as Map<String, dynamic>;
  }

  Future<String> getChatResponse({
    required String message,
    String? context,
  }) async {
    final response = await _post('/chat', {
      'message': message,
      if (context != null) 'context': context,
    });
    return response['response'] as String;
  }

  Future<Map<String, dynamic>> getSchemesAndLoans({
    String? name,
    String? locality,
    String? landArea,
    String? typesOfCrops,
    String? fertilizersAndChemicals,
    String? sourceOfIrrigation,
    String? numberOfCrops,
  }) async {
    try {
      final token = await _authService.getIdToken();
      final url = Uri.parse('${AppConstants.baseUrl}/schemes/suggest');

      final response = await http.post(
        url,
        headers: {
          'Content-Type': 'application/json',
          if (token != null) 'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'name': name,
          'locality': locality,
          'landArea': landArea,
          'typesOfCrops': typesOfCrops,
          'fertilizersAndChemicals': fertilizersAndChemicals,
          'sourceOfIrrigation': sourceOfIrrigation,
          'numberOfCrops': numberOfCrops,
        }),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);


        if (data is List && data.isNotEmpty) {
          final firstScheme = data[0];
          final schemeNames = data
              .map((s) => s['name'] as String? ?? '')
              .toList();
          final eligibility = firstScheme['eligibility'] as List? ?? [];
          final objectives = firstScheme['objectives'] as List? ?? [];

          return {
            'schemeSuggestion': schemeNames.join(', '),
            'schemeEligibilityStatus': 'Likely eligible',
            'schemeDescription': objectives.isNotEmpty
                ? objectives.join('. ')
                : 'Government scheme for farmers.',
            'schemeDocuments': eligibility.isNotEmpty
                ? eligibility.join(', ')
                : 'Please check official sources.',
            'loanSuggestion': 'Kisan Credit Card (KCC)',
            'loanEligibilityStatus': 'Potentially eligible',
            'loanDescription':
                'Agricultural loan with subsidized interest rates.',
            'loanDocuments': 'Land records, ID proof, Bank account details',
            'officialDisclaimer':
                'Please verify eligibility with official government sources.',
            'nextSteps': [
              'Visit nearest CSC',
              'Contact local agriculture office',
              'Apply online at official portal',
            ],
          };
        } else if (data is Map<String, dynamic>) {
          return data;
        }

        return {
          'schemeSuggestion': 'No schemes found',
          'schemeEligibilityStatus': 'Need more information',
          'schemeDescription':
              'Please complete your profile for scheme recommendations.',
          'schemeDocuments': '',
          'loanSuggestion': '',
          'loanEligibilityStatus': 'Need more information',
          'loanDescription': '',
          'loanDocuments': '',
          'officialDisclaimer':
              'Complete your profile for personalized recommendations.',
          'nextSteps': ['Complete onboarding profile'],
        };
      } else {
        throw Exception('Failed to get schemes: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error getting schemes and loans: $e');
    }
  }
}

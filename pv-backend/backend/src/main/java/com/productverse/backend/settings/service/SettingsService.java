package com.productverse.backend.settings.service;

import com.productverse.backend.common.exception.ResourceNotFoundException;
import com.productverse.backend.settings.dto.PlatformSettingDto;
import com.productverse.backend.settings.entity.PlatformSetting;
import com.productverse.backend.settings.repository.PlatformSettingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class SettingsService {

    private final PlatformSettingRepository settingRepository;

    public SettingsService(PlatformSettingRepository settingRepository) {
        this.settingRepository = settingRepository;
    }

    public List<PlatformSettingDto> getAll() {
        return settingRepository.findAll().stream().map(this::toDto).toList();
    }

    public String get(String key, String fallback) {
        return settingRepository.findByKey(key).map(PlatformSetting::getValue).orElse(fallback);
    }

    public BigDecimal getDecimal(String key, BigDecimal fallback) {
        try {
            return new BigDecimal(get(key, fallback.toPlainString()));
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }

    public int getInt(String key, int fallback) {
        try {
            return Integer.parseInt(get(key, String.valueOf(fallback)));
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }

    @Transactional
    public PlatformSettingDto update(String key, String value, String description) {
        PlatformSetting setting = settingRepository.findByKey(key)
                .orElseThrow(() -> new ResourceNotFoundException("Platform setting", key));
        setting.setValue(value);
        if (description != null) {
            setting.setDescription(description);
        }
        return toDto(settingRepository.save(setting));
    }

    private PlatformSettingDto toDto(PlatformSetting s) {
        return new PlatformSettingDto(s.getId(), s.getKey(), s.getValue(),
                s.getDescription(), s.getUpdatedAt());
    }
}

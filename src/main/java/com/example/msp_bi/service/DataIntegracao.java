package com.example.msp_bi.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.time.format.DateTimeFormatter;
import java.time.format.ResolverStyle;
import java.util.Date;
import java.util.Locale;

final class DataIntegracao {

    private static final DateTimeFormatter FORMATO_BRASILEIRO =
            DateTimeFormatter.ofPattern("dd/MM/uuuu", Locale.ROOT)
                    .withResolverStyle(ResolverStyle.STRICT);

    private DataIntegracao() {
    }

    static Date converter(Object valor, String campo) {
        if (valor == null) {
            return null;
        }
        if (!(valor instanceof String texto)) {
            throw new IllegalArgumentException(campo + " deve ser uma data ISO 8601");
        }

        try {
            Instant instante;
            if (texto.matches("\\d{2}/\\d{2}/\\d{4}")) {
                instante = LocalDate.parse(texto, FORMATO_BRASILEIRO)
                        .atStartOfDay().toInstant(ZoneOffset.UTC);
            } else if (texto.length() == 10) {
                instante = LocalDate.parse(texto).atStartOfDay().toInstant(ZoneOffset.UTC);
            } else {
                try {
                    instante = OffsetDateTime.parse(texto).toInstant();
                } catch (DateTimeParseException e) {
                    instante = LocalDateTime.parse(texto).toInstant(ZoneOffset.UTC);
                }
            }
            return Date.from(instante);
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException(campo + " deve ser uma data ISO 8601 válida", e);
        }
    }
}
